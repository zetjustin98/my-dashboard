import axios from "axios";

const MLFLOW = process.env.MLFLOW_TRACKING_URI || "http://localhost:5000";
const EXPERIMENT_NAME = process.env.MLFLOW_EXPERIMENT || "demo";

let cachedExperimentId: string | null = null;

async function resolveExperimentId(): Promise<string> {
  if (cachedExperimentId) return cachedExperimentId;
  const url = `${MLFLOW}/api/2.0/mlflow/experiments/get-by-name`;
  try {
    const resp = await axios.get(url, { params: { experiment_name: EXPERIMENT_NAME }, timeout: 4000 });
    const id = resp.data?.experiment?.experiment_id as string | undefined;
    if (!id) throw new Error("experiment_id not found");
    cachedExperimentId = id;
    return id;
  } catch (e: any) {
    throw new Error(`Failed to resolve experiment '${EXPERIMENT_NAME}': ${e.message}`);
  }
}

export type RunInfo = {
  run_id: string;
  status?: string;
  metrics?: Record<string, number>;
  params?: Record<string, string>;
  tenant?: string | null;
};

export async function fetchRuns(tenantFilter?: string | null): Promise<RunInfo[]> {
  // fetchRuns: Lấy danh sách runs từ MLflow Search API v2.
  // - Nếu có tenantFilter (role orgs) thì filter trực tiếp server-side theo tag 'tenant'.
  // - Mapping trả về: chuyển arrays (tags/metrics/params) -> objects dễ dùng ở frontend.
  // - Chú ý: sản xuất nên phân trang (max_results), demo để giá trị lớn 200.
  const url = `${MLFLOW}/api/2.0/mlflow/runs/search`;
  const experiment_id = await resolveExperimentId();
  const body: any = {
    // Set a high page_size for demo; production should paginate
    max_results: 200,
    experiment_ids: [experiment_id],
  };

  // If you log runs with tag 'tenant', you can set filter: "tags.tenant = 'org_1'"
  if (tenantFilter) {
    body.filter = `tags.tenant = '${tenantFilter}'`;
  }
  const resp = await axios.post(url, body).catch((e) => {
    throw new Error(`Failed to query MLflow: ${e.message}`);
  });

  const runs = (resp.data.runs || []) as any[];
  return runs.map((r) => {
    const tags: Record<string, string> = Object.fromEntries(
      (r.data?.tags || []).map((t: any) => [t.key, t.value])
    );
    const metrics: Record<string, number> = Object.fromEntries(
      (r.data?.metrics || []).map((m: any) => [m.key, m.value])
    );
    const params: Record<string, string> = Object.fromEntries(
      (r.data?.params || []).map((p: any) => [p.key, p.value])
    );
    return {
      run_id: r.info?.run_id,
      status: r.info?.status,
      metrics,
      params,
      tenant: tags["tenant"] || null,
    } as RunInfo;
  });
}

export async function getRunTenant(run_id: string): Promise<string | null> {
  // getRunTenant: Lấy tag 'tenant' của một run cụ thể để xác thực isolation khi ghi feedback.
  // - Dùng MLflow Runs Get API, timeout ngắn để không chặn request lâu.
  const url = `${MLFLOW}/api/2.0/mlflow/runs/get`;
  try {
    const resp = await axios.get(url, { params: { run_id }, timeout: 4000 });
    const tagsArr = (resp.data?.run?.data?.tags || []) as Array<{ key: string; value: string }>;
    const tags: Record<string, string> = Object.fromEntries(tagsArr.map((t) => [t.key, t.value]));
    return tags["tenant"] || null;
  } catch (e: any) {
    throw new Error(`Failed to get run ${run_id}: ${e.message}`);
  }
}

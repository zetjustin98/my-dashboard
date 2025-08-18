import os
import time
import random

import mlflow

MLFLOW_URI = os.environ.get("MLFLOW_TRACKING_URI", "http://localhost:5000")
EXPERIMENT_NAME = os.environ.get("MLFLOW_EXPERIMENT", "demo")
TENANTS = os.environ.get("MLFLOW_TENANTS", "acme,beta").split(",")
RUNS_PER_TENANT = int(os.environ.get("MLFLOW_RUNS_PER_TENANT", "2"))


def main():
    mlflow.set_tracking_uri(MLFLOW_URI)

    try:
        exp_id = mlflow.create_experiment(EXPERIMENT_NAME)
    except Exception:
        exp = mlflow.get_experiment_by_name(EXPERIMENT_NAME)
        exp_id = exp.experiment_id if exp else None

    mlflow.set_experiment(EXPERIMENT_NAME)

    for tenant in TENANTS:
        for i in range(RUNS_PER_TENANT):
            name = f"{tenant}-run-{i+1}"
            with mlflow.start_run(run_name=name) as run:
                mlflow.set_tag("tenant", tenant)
                mlflow.log_param("model", "xgboost")
                mlflow.log_param("dataset", tenant)
                mlflow.log_metric("accuracy", round(random.uniform(0.7, 0.95), 4))
                mlflow.log_metric("loss", round(random.uniform(0.1, 0.5), 4))
                print("created", run.info.run_id, "tenant", tenant)
            time.sleep(0.1)


if __name__ == "__main__":
    main()

# Dedicated MLflow image to avoid installing on each start
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

# Install MLflow and minimal runtime deps
RUN pip install --no-cache-dir mlflow==2.14.1 && \
    apt-get update && apt-get install -y --no-install-recommends curl && \
    rm -rf /var/lib/apt/lists/*

# Workdir holds MLflow DB and artifacts when mounted
WORKDIR /mlflow
EXPOSE 5000

CMD mlflow server --host 0.0.0.0 --port 5000 \
    --backend-store-uri sqlite:////mlflow/mlflow.db \
    --default-artifact-root /mlruns

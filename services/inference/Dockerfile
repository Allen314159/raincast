# CPU-only FastAPI + PyTorch inference service for RainCast.
FROM python:3.12.8-slim-bookworm

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000

RUN groupadd --system --gid 1001 raincast \
    && useradd --system --uid 1001 --gid raincast --create-home raincast

COPY requirements.txt ./

# Install torch from PyTorch's CPU-only wheel index to avoid bundling multi-GB CUDA libraries.
RUN tr -d '\r' < requirements.txt > /tmp/requirements.txt \
    && grep -E '^torch==' /tmp/requirements.txt > /tmp/requirements-torch.txt \
    && grep -Ev '^torch==' /tmp/requirements.txt > /tmp/requirements-rest.txt \
    && pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu -r /tmp/requirements-torch.txt \
    && pip install --no-cache-dir -r /tmp/requirements-rest.txt \
    && rm -f /tmp/requirements.txt /tmp/requirements-torch.txt /tmp/requirements-rest.txt

COPY --chown=raincast:raincast app ./app

USER raincast

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

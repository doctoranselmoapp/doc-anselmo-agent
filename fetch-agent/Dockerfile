FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    AGENT_MAILBOX=true \
    AGENT_PORT=8001

WORKDIR /app

COPY fetch-agent/requirements.txt /app/fetch-agent/requirements.txt
RUN pip install --no-cache-dir -r /app/fetch-agent/requirements.txt

COPY knowledge /app/knowledge
COPY fetch-agent /app/fetch-agent

RUN useradd --create-home --shell /usr/sbin/nologin anselmo \
    && chown -R anselmo:anselmo /app

USER anselmo
WORKDIR /app/fetch-agent

EXPOSE 8001

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD python3 -c "from anselmo_specialist import analyze_text; r = analyze_text('Soy mujer, tengo 60 años y 30 años de aportes'); assert r['evaluation']['estado'] == 'cumple'" || exit 1

CMD ["python3", "agent.py"]

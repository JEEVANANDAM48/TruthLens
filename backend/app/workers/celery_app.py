# Celery / Redis worker placeholder for Phase 2/3 asynchronous video & audio pipelines.
# Intentionally decoupled so Phase 1 FastAPI startup does not require a running Redis broker.

from dataclasses import dataclass


@dataclass(frozen=True)
class WorkerTopology:
    broker_required_in_phase: str = "Phase 3"
    queues: tuple[str, ...] = ("video_forensics", "audio_forensics")


WORKER_TOPOLOGY = WorkerTopology()

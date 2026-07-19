import json
from typing import BinaryIO

from ..config import Settings


class CloudConnections:
    """Lazy GCP adapters; local development does not require Google libraries or credentials."""

    def __init__(self, settings: Settings):
        self.settings = settings

    def publish(self, event_type: str, payload: dict) -> bool:
        if not (
            self.settings.gcp_project_id and self.settings.pubsub_underwriting_topic
        ):
            return False
        from google.cloud import pubsub_v1

        publisher = pubsub_v1.PublisherClient()
        topic = publisher.topic_path(
            self.settings.gcp_project_id, self.settings.pubsub_underwriting_topic
        )
        publisher.publish(topic, json.dumps({"type": event_type, **payload}).encode()).result()
        return True

    def upload_document(
        self, borrower_id: str, filename: str, content_type: str, content: BinaryIO
    ) -> str:
        if not self.settings.gcs_document_bucket:
            raise RuntimeError("GCS_DOCUMENT_BUCKET is not configured")
        from google.cloud import storage

        client = storage.Client(project=self.settings.gcp_project_id)
        bucket = client.bucket(self.settings.gcs_document_bucket)
        object_name = f"borrowers/{borrower_id}/{filename}"
        blob = bucket.blob(object_name)
        blob.upload_from_file(content, content_type=content_type, rewind=True)
        return f"gs://{self.settings.gcs_document_bucket}/{object_name}"


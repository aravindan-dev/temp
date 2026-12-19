#!/usr/bin/env python3
"""
Tillo POS - GitHub Webhook Deployment Listener
Listens for GitHub push webhooks on /webhook (or /api/webhook) and triggers automated deployment.
"""

import os
import sys
import hmac
import hashlib
import json
import logging
import threading
import subprocess
from http.server import HTTPServer, BaseHTTPRequestHandler

PORT = int(os.environ.get("WEBHOOK_PORT", 9000))
SECRET = os.environ.get("WEBHOOK_SECRET", "88a1add279bad838470c76a27251da1f716c7686").encode("utf-8")
DEPLOY_SCRIPT = "/opt/projects/Tillo-POS-Software/deploy/deploy.sh"
LOG_FILE = "/var/log/tillo-webhook.log"

logging.basicConfig(
    level=logging.INFO,
    format="[%(asctime)s] %(levelname)s: %(message)s",
    handlers=[
        logging.FileHandler(LOG_FILE),
        logging.StreamHandler(sys.stdout)
    ]
)

# Deployment lock to prevent concurrent build collisions
deploy_lock = threading.Lock()

def verify_signature(payload_bytes, hub_signature):
    if not SECRET:
        return True
    if not hub_signature:
        return False
    parts = hub_signature.split("=", 1)
    if len(parts) != 2:
        return False
    algo, signature = parts
    if algo == "sha256":
        expected = hmac.new(SECRET, payload_bytes, hashlib.sha256).hexdigest()
        return hmac.compare_digest(expected, signature)
    elif algo == "sha1":
        expected = hmac.new(SECRET, payload_bytes, hashlib.sha1).hexdigest()
        return hmac.compare_digest(expected, signature)
    return False

def run_deployment_worker(commit_sha=None, pusher_name="unknown"):
    if not deploy_lock.acquire(blocking=False):
        logging.warning("Deployment already in progress! Skipping duplicate trigger.")
        return

    try:
        logging.info("Starting deployment execution (commit: %s, pusher: %s)...", commit_sha, pusher_name)
        result = subprocess.run(
            ["/bin/bash", DEPLOY_SCRIPT],
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True
        )
        if result.returncode == 0:
            logging.info("Deployment finished successfully!")
        else:
            logging.error("Deployment failed with exit code %s. Output:\n%s", result.returncode, result.output)
    except Exception as e:
        logging.exception("Exception during deployment execution: %s", e)
    finally:
        deploy_lock.release()

class WebhookHandler(BaseHTTPRequestHandler):
    server_version = "TilloCI/1.0"

    def do_GET(self):
        if self.path in ["/health", "/status", "/api/webhook/health", "/webhook/health"]:
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            is_busy = deploy_lock.locked()
            resp = {
                "status": "healthy",
                "service": "tillo-webhook-ci",
                "deploying": is_busy
            }
            self.wfile.write(json.dumps(resp).encode("utf-8"))
        else:
            self.send_response(200)
            self.send_header("Content-Type", "text/plain")
            self.end_headers()
            self.wfile.write(b"Tillo POS GitHub Webhook Deployment Endpoint is Active.\n")

    def do_POST(self):
        if self.path not in ["/webhook", "/api/webhook", "/api/deploy"]:
            self.send_response(404)
            self.end_headers()
            self.wfile.write(b"Not Found")
            return

        content_length = int(self.headers.get("Content-Length", 0))
        payload_bytes = self.rfile.read(content_length)

        # 1. Verify GitHub Signature
        hub_signature_256 = self.headers.get("X-Hub-Signature-256")
        hub_signature_1 = self.headers.get("X-Hub-Signature")
        signature = hub_signature_256 or hub_signature_1

        if not verify_signature(payload_bytes, signature):
            logging.warning("Signature verification failed from IP %s", self.client_address[0])
            self.send_response(403)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"error": "Invalid signature"}).encode("utf-8"))
            return

        # 2. Check Event Type
        event_type = self.headers.get("X-GitHub-Event", "push")
        if event_type == "ping":
            logging.info("Received ping event from GitHub. Webhook configured successfully!")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"msg": "Pong! Webhook is verified."}).encode("utf-8"))
            return

        if event_type != "push":
            logging.info("Ignoring non-push event: %s", event_type)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"msg": f"Event {event_type} ignored"}).encode("utf-8"))
            return

        # 3. Parse JSON Payload
        try:
            payload = json.loads(payload_bytes.decode("utf-8"))
        except Exception as e:
            logging.error("Failed to parse JSON payload: %s", e)
            self.send_response(400)
            self.end_headers()
            self.wfile.write(b"Invalid JSON")
            return

        ref = payload.get("ref", "")
        # Only deploy main branch
        if ref != "refs/heads/main":
            logging.info("Push event on branch '%s' ignored. Only 'refs/heads/main' triggers deployment.", ref)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"msg": f"Branch {ref} ignored"}).encode("utf-8"))
            return

        commit_sha = payload.get("after", "HEAD")
        pusher = payload.get("pusher", {}).get("name", "unknown")
        logging.info("Valid push received for main branch: commit %s by %s", commit_sha[:7], pusher)

        # Launch deployment in background thread
        thread = threading.Thread(target=run_deployment_worker, args=(commit_sha, pusher), daemon=True)
        thread.start()

        self.send_response(202)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        resp = {
            "status": "accepted",
            "message": "Deployment initiated for commit " + commit_sha[:7],
            "commit": commit_sha
        }
        self.wfile.write(json.dumps(resp).encode("utf-8"))

    def log_message(self, format, *args):
        # Delegate to standard logging
        logging.info("%s - - %s", self.client_address[0], format % args)

def run():
    server_address = ("127.0.0.1", PORT)
    httpd = HTTPServer(server_address, WebhookHandler)
    logging.info("Tillo Webhook Server running on http://127.0.0.1:%s", PORT)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()
        logging.info("Webhook server stopped.")

if __name__ == "__main__":
    run()

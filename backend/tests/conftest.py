"""Runs before the app is imported: isolate tests from real feeds, network and .env."""
import os
import tempfile

os.environ["QRS_DATABASE_PATH"] = os.path.join(tempfile.mkdtemp(), "test.db")
os.environ["QRS_ENABLE_TLS_CHECK"] = "false"
os.environ["QRS_FEED_AUTO_UPDATE"] = "false"
os.environ["QRS_SAFE_BROWSING_API_KEY"] = ""
os.environ["QRS_ABUSECH_AUTH_KEY"] = ""
os.environ["QRS_REQUIRE_INTEL_FOR_LOW_RISK"] = "true"
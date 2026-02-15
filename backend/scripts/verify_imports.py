
import sys

print("Verifying imports...")
try:
    import numpy
    print(f"✅ numpy: {numpy.__version__}")
except ImportError as e:
    print(f"❌ numpy failed: {e}")

try:
    import umap
    print(f"✅ umap-learn: imported successfully")
except ImportError as e:
    print(f"❌ umap-learn failed: {e}")

try:
    import google.generativeai as genai
    print(f"✅ google-generativeai: {genai.__version__}")
except ImportError as e:
    print(f"❌ google-generativeai failed: {e}")

try:
    import numba
    print(f"✅ numba: {numba.__version__}")
except ImportError as e:
    print(f"❌ numba failed: {e}")

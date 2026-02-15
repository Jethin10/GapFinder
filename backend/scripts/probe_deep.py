
import sys
import os

try:
    import dp.agent
    print(f"✅ Imported dp.agent from {dp.agent.__file__}")
    print(f"Contents of dp.agent: {dir(dp.agent)}")
    
    # Check parent dir
    parent_dir = os.path.dirname(dp.agent.__file__)
    print(f"Listing {parent_dir}:")
    for item in os.listdir(parent_dir):
        print(f" - {item}")
        
    # Check tools subdir if exists
    tools_dir = os.path.join(parent_dir, "tools")
    if os.path.exists(tools_dir):
        print(f"Listing {tools_dir}:")
        for item in os.listdir(tools_dir):
             print(f" - {item}")
    else:
        print(f"❌ {tools_dir} does not exist")

except ImportError as e:
    print(f"❌ Failed to import dp.agent: {e}")
except Exception as e:
    print(f"❌ Error: {e}")

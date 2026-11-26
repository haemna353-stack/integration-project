#!/usr/bin/env python3
"""
Download Retailrocket E-commerce Dataset from Hugging Face mirror.

Dataset: DanielKiani/RetailRocket-Recommender-Data
Files:
- events.csv (~94MB)
- item_properties_part1.csv (~484MB)
- item_properties_part2.csv (~409MB)
- category_tree.csv (~14KB)
"""

import os
import sys
import requests
from pathlib import Path
from tqdm import tqdm


# Hugging Face dataset URLs
HF_BASE_URL = "https://huggingface.co/datasets/DanielKiani/RetailRocket-Recommender-Data/resolve/main/data/RetailRocket-Recommender-Data/data"

FILES = {
    "events.csv": f"{HF_BASE_URL}/events.csv",
    "item_properties_part1.csv": f"{HF_BASE_URL}/item_properties_part1.csv",
    "item_properties_part2.csv": f"{HF_BASE_URL}/item_properties_part2.csv",
    "category_tree.csv": f"{HF_BASE_URL}/category_tree.csv",
}

# Expected file sizes for verification
EXPECTED_SIZES = {
    "events.csv": 94237913,
    "item_properties_part1.csv": 484315749,
    "item_properties_part2.csv": 408929907,
    "category_tree.csv": 14454,
}


def download_file(url: str, dest_path: Path, expected_size: int = None) -> bool:
    """Download a file with progress bar."""
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    
    # Check if file already exists with correct size
    if dest_path.exists():
        if expected_size is None or dest_path.stat().st_size == expected_size:
            print(f"✓ {dest_path.name} already exists ({dest_path.stat().st_size:,} bytes)")
            return True
        else:
            print(f"⚠ {dest_path.name} exists but size mismatch, re-downloading...")
    
    print(f"⬇ Downloading {dest_path.name}...")
    
    try:
        response = requests.get(url, stream=True, timeout=300)
        response.raise_for_status()
        
        total_size = int(response.headers.get('content-length', 0))
        if expected_size and total_size != expected_size:
            print(f"  Warning: Content-Length ({total_size}) != expected ({expected_size})")
        
        with open(dest_path, 'wb') as f, tqdm(
            desc=dest_path.name,
            total=total_size,
            unit='B',
            unit_scale=True,
            unit_divisor=1024,
        ) as pbar:
            for chunk in response.iter_content(chunk_size=8192):
                if chunk:
                    f.write(chunk)
                    pbar.update(len(chunk))
        
        actual_size = dest_path.stat().st_size
        print(f"✓ {dest_path.name} downloaded ({actual_size:,} bytes)")
        
        if expected_size and actual_size != expected_size:
            print(f"  Warning: Downloaded size ({actual_size}) != expected ({expected_size})")
            return False
        
        return True
        
    except Exception as e:
        print(f"✗ Failed to download {dest_path.name}: {e}")
        if dest_path.exists():
            dest_path.unlink()
        return False


def combine_item_properties(raw_dir: Path) -> bool:
    """Combine item_properties_part1.csv and item_properties_part2.csv into item_properties.csv."""
    part1 = raw_dir / "item_properties_part1.csv"
    part2 = raw_dir / "item_properties_part2.csv"
    combined = raw_dir / "item_properties.csv"
    
    if combined.exists():
        print(f"✓ item_properties.csv already exists")
        return True
    
    if not part1.exists() or not part2.exists():
        print("✗ Part files missing, cannot combine")
        return False
    
    print("🔄 Combining item_properties_part1.csv and item_properties_part2.csv...")
    
    try:
        # Read part1 (includes header)
        with open(part1, 'r') as f1:
            header = f1.readline()
            content1 = f1.read()
        
        # Read part2 (skip header)
        with open(part2, 'r') as f2:
            f2.readline()  # skip header
            content2 = f2.read()
        
        # Write combined file
        with open(combined, 'w') as f:
            f.write(header)
            f.write(content1)
            f.write(content2)
        
        print(f"✓ Combined into item_properties.csv ({combined.stat().st_size:,} bytes)")
        return True
        
    except Exception as e:
        print(f"✗ Failed to combine item properties: {e}")
        return False


def verify_files(raw_dir: Path) -> bool:
    """Verify all expected files exist with correct columns."""
    print("\n🔍 Verifying downloaded files...")
    
    required_files = {
        "events.csv": ["timestamp", "visitorid", "event", "itemid", "transactionid"],
        "item_properties.csv": ["timestamp", "itemid", "property", "value"],
        "category_tree.csv": ["categoryid", "parentid"],
    }
    
    all_ok = True
    for filename, expected_cols in required_files.items():
        filepath = raw_dir / filename
        if not filepath.exists():
            print(f"✗ Missing: {filename}")
            all_ok = False
            continue
        
        # Check columns
        try:
            import pandas as pd
            df = pd.read_csv(filepath, nrows=0)
            actual_cols = list(df.columns)
            if actual_cols == expected_cols:
                print(f"✓ {filename}: columns match {actual_cols}")
            else:
                print(f"⚠ {filename}: columns differ. Expected {expected_cols}, got {actual_cols}")
        except Exception as e:
            print(f"✗ {filename}: failed to read columns - {e}")
            all_ok = False
    
    return all_ok


def main():
    raw_dir = Path("data-pipeline/data/raw")
    raw_dir.mkdir(parents=True, exist_ok=True)
    
    print("=" * 60)
    print("Retailrocket Dataset Download")
    print("=" * 60)
    print(f"Target directory: {raw_dir.absolute()}")
    print()
    
    # Download all files
    success = True
    for filename, url in FILES.items():
        expected_size = EXPECTED_SIZES.get(filename)
        if not download_file(url, raw_dir / filename, expected_size):
            success = False
    
    # Combine item properties
    if success:
        if not combine_item_properties(raw_dir):
            success = False
    
    # Verify
    if success:
        if not verify_files(raw_dir):
            success = False
    
    print("\n" + "=" * 60)
    if success:
        print("✅ All files downloaded and verified successfully!")
        print(f"Files in {raw_dir}:")
        for f in sorted(raw_dir.glob("*.csv")):
            print(f"  - {f.name} ({f.stat().st_size:,} bytes)")
    else:
        print("❌ Some downloads failed")
        sys.exit(1)


if __name__ == "__main__":
    main()
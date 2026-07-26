#!/usr/bin/env python3
import csv
import json
import os
import re

"""
Script to parse the academic running course list CSV
and generate data/courses_db.js for Fractable auto-fill.
"""

CSV_FILE = "data/TIME TABLE JULY26-NOV26 - AcadRunningCourseListByDepartme.csv"
OUTPUT_FILE = "data/courses_db.js"


def clean_location(loc):
    if not loc:
        return ""
    # Strip room capacity strings like '-Capacity:120', ' (Capacity - 70)', etc.
    return re.sub(r"[\-\s\(\)]*Capacity.*", "", loc, flags=re.IGNORECASE).strip()


def extract_slot(slot_code):
    if not slot_code:
        return ""
    # e.g., 'C_JUL26-NOV26' -> 'c', 'AN2_JUL26-NOV26' -> 'an2'
    parts = slot_code.split("_")
    return parts[0].strip().lower()


def generate_db():
    catalog = {}
    if not os.path.exists(CSV_FILE):
        print(f"Error: {CSV_FILE} not found.")
        return

    with open(CSV_FILE, mode="r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            code = row.get("Course Code", "").strip().upper()
            if not code:
                continue

            name = row.get("Course Name", "").strip()
            instructors = (
                row.get("Instructor name", "").strip()
                or row.get("Coordinator Name", "").strip()
            )
            if instructors == "Unspecified":
                instructors = ""

            location = clean_location(row.get("Room No.", ""))
            slot = extract_slot(row.get("Course Slot Code", ""))
            segment = row.get("Segment Name", "").strip() or "1-6"

            if code not in catalog or (slot and not catalog[code]["slot"]):
                catalog[code] = {
                    "code": code,
                    "name": name,
                    "instructors": instructors,
                    "location": location,
                    "slot": slot,
                    "segment": segment,
                }

    os.makedirs(os.path.dirname(OUTPUT_FILE), exist_ok=True)
    with open(OUTPUT_FILE, "w", encoding="utf-8") as out:
        out.write("// Auto-generated course database from CSV\n")
        out.write("window.COURSE_CATALOG = ")
        json.dump(catalog, out, indent=2)
        out.write(";\n")

    print(f"Successfully generated {OUTPUT_FILE} with {len(catalog)} courses.")


if __name__ == "__main__":
    generate_db()

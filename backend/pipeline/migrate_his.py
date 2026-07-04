import sqlite3
import datetime
import json
import os

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CACHE_DB = os.path.join(PROJECT_ROOT, "backend", "data", "cache.db")

def run_migration():
    print(f"Connecting to database: {CACHE_DB}")
    conn = sqlite3.connect(CACHE_DB)
    cursor = conn.cursor()

    # 1. Expand / Recreate Appointments Table with HIS Fields
    cursor.execute("DROP TABLE IF EXISTS appointments;")
    cursor.execute("""
    CREATE TABLE appointments (
        appointment_id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id INTEGER NOT NULL,
        doctor_id INTEGER NOT NULL,
        appointment_date TEXT NOT NULL,
        appointment_time TEXT NOT NULL,
        status TEXT DEFAULT 'Scheduled',
        reason TEXT,
        priority TEXT DEFAULT 'Routine',
        notes TEXT,
        room TEXT,
        department TEXT,
        checkin_time TEXT,
        checkout_time TEXT,
        waiting_time INTEGER,
        FOREIGN KEY (patient_id) REFERENCES patients(subject_id),
        FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id)
    );
    """)
    print("Recreated and expanded appointments table.")

    # 2. Create Doctor Schedule Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS doctor_schedule (
        schedule_id INTEGER PRIMARY KEY AUTOINCREMENT,
        doctor_id INTEGER NOT NULL,
        day_of_week TEXT NOT NULL,
        shift_start TEXT NOT NULL,
        shift_end TEXT NOT NULL,
        room TEXT,
        FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id)
    );
    """)

    # 3. Create Doctor Attendance Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS doctor_attendance (
        attendance_id INTEGER PRIMARY KEY AUTOINCREMENT,
        doctor_id INTEGER NOT NULL,
        date TEXT NOT NULL,
        checkin_time TEXT,
        checkout_time TEXT,
        status TEXT DEFAULT 'Present',
        FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id)
    );
    """)

    # 4. Create Doctor Leave Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS doctor_leave (
        leave_id INTEGER PRIMARY KEY AUTOINCREMENT,
        doctor_id INTEGER NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        reason TEXT,
        status TEXT DEFAULT 'Pending',
        FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id)
    );
    """)

    # 5. Create Admissions Metadata Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS admissions_metadata (
        hadm_id INTEGER PRIMARY KEY,
        subject_id INTEGER NOT NULL,
        bed_number TEXT,
        ward TEXT,
        emergency_contact_name TEXT,
        emergency_contact_phone TEXT,
        insurance_carrier TEXT,
        discharge_plan TEXT,
        followup_status TEXT DEFAULT 'None',
        FOREIGN KEY (subject_id) REFERENCES patients(subject_id)
    );
    """)
    print("Created HIS doctor schedules, attendance, leaves, and admissions metadata tables.")

    # --- SEEDING DATA ---
    cursor.execute("SELECT subject_id FROM patients LIMIT 20;")
    real_patient_ids = [r[0] for r in cursor.fetchall()]
    if not real_patient_ids:
        real_patient_ids = [10000032, 10001217, 10001725, 10002428, 10002495]

    today_str = datetime.date.today().isoformat()
    tomorrow_str = (datetime.date.today() + datetime.timedelta(days=1)).isoformat()
    yesterday_str = (datetime.date.today() - datetime.timedelta(days=1)).isoformat()

    # Seed Doctor Schedules
    schedules = [
        (1, 'Monday', '08:00', '16:00', 'Room 101'),
        (1, 'Wednesday', '08:00', '16:00', 'Room 101'),
        (2, 'Tuesday', '09:00', '17:00', 'Room 202'),
        (2, 'Thursday', '09:00', '17:00', 'Room 202'),
        (3, 'Monday', '07:00', '15:00', 'ICU-A'),
        (3, 'Friday', '07:00', '15:00', 'ICU-A')
    ]
    cursor.executemany("""
        INSERT INTO doctor_schedule (doctor_id, day_of_week, shift_start, shift_end, room)
        VALUES (?, ?, ?, ?, ?);
    """, schedules)

    # Seed Doctor Attendance
    attendance = [
        (1, today_str, '07:55', None, 'Present'),
        (2, today_str, '08:45', None, 'Present'),
        (3, yesterday_str, '06:58', '15:05', 'Present'),
        (4, yesterday_str, '09:55', '18:10', 'Present')
    ]
    cursor.executemany("""
        INSERT INTO doctor_attendance (doctor_id, date, checkin_time, checkout_time, status)
        VALUES (?, ?, ?, ?, ?);
    """, attendance)

    # Seed Doctor Leaves
    leaves = [
        (1, tomorrow_str, tomorrow_str, 'Medical Checkup', 'Approved'),
        (2, (datetime.date.today() + datetime.timedelta(days=5)).isoformat(), 
         (datetime.date.today() + datetime.timedelta(days=7)).isoformat(), 'Annual Vacation', 'Pending')
    ]
    cursor.executemany("""
        INSERT INTO doctor_leave (doctor_id, start_date, end_date, reason, status)
        VALUES (?, ?, ?, ?, ?);
    """, leaves)

    # Seed Appointments
    appointments_data = [
        (real_patient_ids[0], 1, today_str, "09:00", "Scheduled", "Routine Cardiology Follow-up", "Routine", "Echocardiogram review needed", "Room 101", "Cardiology", None, None, 0),
        (real_patient_ids[1], 2, today_str, "10:30", "Scheduled", "Renal Clearance Assessment", "Urgent", "Monitor elevated serum creatinine", "Room 202", "Nephrology", None, None, 0),
        (real_patient_ids[2], 3, today_str, "13:00", "In-Progress", "Post-ICU Pulmonary Evaluation", "Emergency", "Ventilator weaning assessment", "ICU-A", "ICU Medicine", "12:55", None, 5),
        (real_patient_ids[3], 4, today_str, "14:30", "Scheduled", "Hypertension Management Intake", "Routine", "Adjust lisinopril titration", "Room 303", "Internal Medicine", None, None, 0),
        (real_patient_ids[4], 1, tomorrow_str, "09:30", "Scheduled", "Chronic Angina Status Review", "Routine", "Post-discharge check-in", "Room 101", "Cardiology", None, None, 0),
        (real_patient_ids[min(5, len(real_patient_ids)-1)], 5, tomorrow_str, "11:15", "Scheduled", "COPD Exacerbation Consultation", "Urgent", "Spirometry evaluation scheduled", "Room 404", "Pulmonology", None, None, 0),
        (real_patient_ids[min(6, len(real_patient_ids)-1)], 4, yesterday_str, "10:00", "Completed", "Annual Physical Exam", "Routine", "Labs normal, vitals stable", "Room 303", "Internal Medicine", "09:50", "10:25", 10),
        (real_patient_ids[min(7, len(real_patient_ids)-1)], 2, yesterday_str, "15:00", "Completed", "Anemia Management Review", "Routine", "Hemoglobin stabilized to 11.2", "Room 202", "Nephrology", "14:58", "15:20", 2),
        (real_patient_ids[min(8, len(real_patient_ids)-1)], 1, yesterday_str, "11:30", "Cancelled", "Chest Pain Intake", "Emergency", "Patient admitted directly to Emergency Dept.", "Room 101", "Cardiology", None, None, 0)
    ]
    cursor.executemany("""
        INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, status, reason, priority, notes, room, department, checkin_time, checkout_time, waiting_time)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    """, appointments_data)

    # Seed Admissions Metadata (Bed allocations and insurance info mapped to MIMIC-IV admissions)
    cursor.execute("SELECT hadm_id, subject_id FROM admissions LIMIT 50;")
    real_admissions = cursor.fetchall()
    metadata_rows = []
    wards = ["MICU", "CCU", "SICU", "General Ward A", "General Ward B"]
    insurance_carriers = ["Blue Cross", "Medicare", "Medicaid", "UnitedHealth", "Aetna"]
    for i, (hadm_id, subject_id) in enumerate(real_admissions):
        bed_num = f"Bed-{100 + i}"
        ward = wards[i % len(wards)]
        carrier = insurance_carriers[i % len(insurance_carriers)]
        plan = "Daily vitals check, maintain IV fluids, prepare physical therapy" if i % 2 == 0 else "Titrate meds, monitor SpO2, scheduled labs"
        followup = "Pending Review" if i % 3 == 0 else "Scheduled"
        metadata_rows.append((hadm_id, subject_id, bed_num, ward, f"Contact Name {i}", f"617-555-{1000 + i}", carrier, plan, followup))

    cursor.executemany("""
        INSERT OR REPLACE INTO admissions_metadata (hadm_id, subject_id, bed_number, ward, emergency_contact_name, emergency_contact_phone, insurance_carrier, discharge_plan, followup_status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
    """, metadata_rows)
    print(f"Seeded {len(metadata_rows)} admissions metadata rows.")

    conn.commit()
    conn.close()
    print("HIS Migration completed successfully!")

if __name__ == '__main__':
    run_migration()

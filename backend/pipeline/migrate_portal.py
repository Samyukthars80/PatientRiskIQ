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

    # 1. Create Doctors Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS doctors (
        doctor_id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        department TEXT NOT NULL,
        specialization TEXT NOT NULL,
        email TEXT,
        phone TEXT,
        status TEXT DEFAULT 'Active',
        availability TEXT,
        dashboard_preferences TEXT
    );
    """)

    # 2. Create Appointments Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS appointments (
        appointment_id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id INTEGER NOT NULL,
        doctor_id INTEGER NOT NULL,
        appointment_date TEXT NOT NULL,
        appointment_time TEXT NOT NULL,
        status TEXT DEFAULT 'Scheduled',
        reason TEXT,
        priority TEXT DEFAULT 'Routine',
        notes TEXT,
        FOREIGN KEY (patient_id) REFERENCES patients(subject_id),
        FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id)
    );
    """)

    # 3. Create Notifications Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS notifications (
        notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        type TEXT NOT NULL,
        severity TEXT DEFAULT 'Info',
        timestamp TEXT NOT NULL,
        is_read INTEGER DEFAULT 0,
        patient_id INTEGER,
        FOREIGN KEY (patient_id) REFERENCES patients(subject_id)
    );
    """)

    # 4. Create Settings Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
    );
    """)

    # --- SEEDING DATA ---
    # Fetch real patient IDs to link appointments
    cursor.execute("SELECT subject_id FROM patients LIMIT 20;")
    real_patient_ids = [r[0] for r in cursor.fetchall()]
    if not real_patient_ids:
        print("WARNING: No real patients found to seed appointments.")
        real_patient_ids = [10000032, 10001217, 10001725, 10002428, 10002495]

    # Seed Doctors
    cursor.execute("SELECT COUNT(*) FROM doctors;")
    if cursor.fetchone()[0] == 0:
        doctors_data = [
            ("Dr. Helen Vance", "Cardiology", "Heart Failure & Arrhythmia", "h.vance@mitchellhealth.org", "617-555-0143", "Active", "Mon-Wed 8AM-4PM", "{}"),
            ("Dr. Robert Chen", "Nephrology", "Acute Kidney Injury & dialysis", "r.chen@mitchellhealth.org", "617-555-0188", "Active", "Tue-Thu 9AM-5PM", "{}"),
            ("Dr. Sarah Jenkins", "ICU Medicine", "Intensive Care & Critical Support", "s.jenkins@mitchellhealth.org", "617-555-0199", "Active", "Mon-Fri 7AM-3PM", "{}"),
            ("Dr. Arthur Pendelton", "Internal Medicine", "General Inpatient Care", "a.pendelton@mitchellhealth.org", "617-555-0122", "Active", "Wed-Fri 10AM-6PM", "{}"),
            ("Dr. Clara Oswald", "Pulmonology", "Respiratory Failures & COPD", "c.oswald@mitchellhealth.org", "617-555-0155", "Active", "Mon-Thu 9AM-4PM", "{}")
        ]
        cursor.executemany("""
            INSERT INTO doctors (name, department, specialization, email, phone, status, availability, dashboard_preferences)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?);
        """, doctors_data)
        print(f"Seeded {len(doctors_data)} doctors.")

    # Seed Appointments
    cursor.execute("SELECT COUNT(*) FROM appointments;")
    if cursor.fetchone()[0] == 0:
        today_str = datetime.date.today().isoformat()
        tomorrow_str = (datetime.date.today() + datetime.timedelta(days=1)).isoformat()
        yesterday_str = (datetime.date.today() - datetime.timedelta(days=1)).isoformat()

        appointments_data = [
            # Today's appointments
            (real_patient_ids[0], 1, today_str, "09:00", "Scheduled", "Routine Cardiology Follow-up", "Routine", "Echocardiogram review needed"),
            (real_patient_ids[1], 2, today_str, "10:30", "Scheduled", "Renal Clearance Assessment", "Urgent", "Monitor elevated serum creatinine"),
            (real_patient_ids[2], 3, today_str, "13:00", "In-Progress", "Post-ICU Pulmonary Evaluation", "Emergency", "Ventilator weaning assessment"),
            (real_patient_ids[3], 4, today_str, "14:30", "Scheduled", "Hypertension Management Intake", "Routine", "Adjust lisinopril titration"),
            # Tomorrow's appointments
            (real_patient_ids[4], 1, tomorrow_str, "09:30", "Scheduled", "Chronic Angina Status Review", "Routine", "Post-discharge check-in"),
            (real_patient_ids[min(5, len(real_patient_ids)-1)], 5, tomorrow_str, "11:15", "Scheduled", "COPD Exacerbation Consultation", "Urgent", "Spirometry evaluation scheduled"),
            # Yesterday's / Completed appointments
            (real_patient_ids[min(6, len(real_patient_ids)-1)], 4, yesterday_str, "10:00", "Completed", "Annual Physical Exam", "Routine", "Labs normal, vitals stable"),
            (real_patient_ids[min(7, len(real_patient_ids)-1)], 2, yesterday_str, "15:00", "Completed", "Anemia Management Review", "Routine", "Hemoglobin stabilized to 11.2"),
            (real_patient_ids[min(8, len(real_patient_ids)-1)], 1, yesterday_str, "11:30", "Cancelled", "Chest Pain Intake", "Emergency", "Patient admitted directly to Emergency Dept.")
        ]
        cursor.executemany("""
            INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, status, reason, priority, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?);
        """, appointments_data)
        print(f"Seeded {len(appointments_data)} appointments.")

    # Seed Notifications
    cursor.execute("SELECT COUNT(*) FROM notifications;")
    if cursor.fetchone()[0] == 0:
        now_str = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        notifications_data = [
            ("Critical Lab Result", f"Patient {real_patient_ids[1]} has abnormal Potassium level (5.8 mEq/L). Action required.", "Lab", "Critical", now_str, 0, real_patient_ids[1]),
            ("Critical Lab Result", f"Patient {real_patient_ids[2]} has abnormal Creatinine level (2.4 mg/dL). Action required.", "Lab", "Critical", now_str, 0, real_patient_ids[2]),
            ("High Readmission Risk Alert", f"Patient {real_patient_ids[3]} has overall risk score > 80% (GNN output). Review preventive plan.", "Risk", "Warning", now_str, 0, real_patient_ids[3]),
            ("New Hospital Admission", f"Patient {real_patient_ids[4]} admitted to MICU ward. Care coordination initiated.", "Admission", "Info", now_str, 0, real_patient_ids[4]),
            ("Appointment Rescheduled", "Dr. Vance's 9:00 AM cardiology consultation has been moved to Thursday.", "Appointment", "Info", now_str, 0, None)
        ]
        cursor.executemany("""
            INSERT INTO notifications (title, message, type, severity, timestamp, is_read, patient_id)
            VALUES (?, ?, ?, ?, ?, ?, ?);
        """, notifications_data)
        print(f"Seeded {len(notifications_data)} notifications.")

    # Seed Settings
    cursor.execute("SELECT COUNT(*) FROM settings;")
    if cursor.fetchone()[0] == 0:
        settings_data = [
            ("hospital_info", json.dumps({
                "name": "Boston Mitchell Clinical Hospital",
                "department": "Critical Care Medicine & Cardiology Unit",
                "phone": "+1 (617) 555-0100",
                "address": "75 Francis St, Boston, MA 02115",
                "code": "BMCH-EAST"
            })),
            ("doctor_preferences", json.dumps({
                "doctor_id": 1,
                "default_tab": "dashboard",
                "theme": "dark",
                "refresh_interval": 30
            })),
            ("ai_settings", json.dumps({
                "model": "Clinical-GNN-v2.1",
                "explanation_format": "SHAP summary",
                "temperature": 0.2,
                "auto_generate_notes": True
            }))
        ]
        cursor.executemany("""
            INSERT INTO settings (key, value)
            VALUES (?, ?);
        """, settings_data)
        print(f"Seeded {len(settings_data)} settings.")

    conn.commit()
    conn.close()
    print("Migration finished successfully!")

if __name__ == '__main__':
    run_migration()

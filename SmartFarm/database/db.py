import os
import sqlite3

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(BASE_DIR, "smartfarm.db")


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_connection()
    cur = conn.cursor()

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS recommendation_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nitrogen REAL NOT NULL,
            phosphorus REAL NOT NULL,
            potassium REAL NOT NULL,
            ph REAL NOT NULL,
            temperature REAL NOT NULL,
            rainfall REAL NOT NULL,
            humidity REAL NOT NULL,
            soil_type TEXT NOT NULL,
            water_availability TEXT NOT NULL,
            season TEXT NOT NULL,
            farming_type TEXT NOT NULL,
            state TEXT NOT NULL,
            ml_predicted_crop TEXT NOT NULL,
            top_recommended_crop TEXT NOT NULL,
            suitability_score INTEGER NOT NULL,
            alternative_crops TEXT NOT NULL,
            details_json TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS soil_analysis_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nitrogen REAL NOT NULL,
            phosphorus REAL NOT NULL,
            potassium REAL NOT NULL,
            ph REAL NOT NULL,
            soil_type TEXT NOT NULL,
            overall_status TEXT NOT NULL,
            summary TEXT NOT NULL,
            details_json TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS crop_knowledge (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            crop_name TEXT UNIQUE NOT NULL,
            season TEXT NOT NULL,
            soil_requirement TEXT NOT NULL,
            water_requirement TEXT NOT NULL,
            duration_days TEXT NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS market_prices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            commodity TEXT NOT NULL,
            state TEXT NOT NULL,
            market TEXT NOT NULL,
            month TEXT NOT NULL,
            min_price REAL NOT NULL,
            max_price REAL NOT NULL,
            modal_price REAL NOT NULL
        )
        """
    )

    conn.commit()
    conn.close()


def save_recommendation(record: dict) -> int:
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO recommendation_history (
            nitrogen, phosphorus, potassium, ph, temperature, rainfall, humidity,
            soil_type, water_availability, season, farming_type, state,
            ml_predicted_crop, top_recommended_crop, suitability_score,
            alternative_crops, details_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            record["nitrogen"],
            record["phosphorus"],
            record["potassium"],
            record["ph"],
            record["temperature"],
            record["rainfall"],
            record["humidity"],
            record["soil_type"],
            record["water_availability"],
            record["season"],
            record["farming_type"],
            record["state"],
            record["ml_predicted_crop"],
            record["top_recommended_crop"],
            record["suitability_score"],
            record["alternative_crops"],
            record["details_json"],
        ),
    )
    row_id = cur.lastrowid
    conn.commit()
    conn.close()
    return row_id


def save_soil_analysis(record: dict) -> int:
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO soil_analysis_history (
            nitrogen, phosphorus, potassium, ph, soil_type,
            overall_status, summary, details_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            record["nitrogen"],
            record["phosphorus"],
            record["potassium"],
            record["ph"],
            record["soil_type"],
            record["overall_status"],
            record["summary"],
            record["details_json"],
        ),
    )
    row_id = cur.lastrowid
    conn.commit()
    conn.close()
    return row_id


def get_recommendations():
    conn = get_connection()
    rows = conn.execute(
        "SELECT * FROM recommendation_history ORDER BY datetime(created_at) DESC, id DESC"
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def get_soil_history():
    conn = get_connection()
    rows = conn.execute(
        "SELECT * FROM soil_analysis_history ORDER BY datetime(created_at) DESC, id DESC"
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def delete_recommendation(record_id: int) -> bool:
    conn = get_connection()
    cur = conn.execute("DELETE FROM recommendation_history WHERE id = ?", (record_id,))
    conn.commit()
    deleted = cur.rowcount > 0
    conn.close()
    return deleted


def delete_soil_record(record_id: int) -> bool:
    conn = get_connection()
    cur = conn.execute("DELETE FROM soil_analysis_history WHERE id = ?", (record_id,))
    conn.commit()
    deleted = cur.rowcount > 0
    conn.close()
    return deleted

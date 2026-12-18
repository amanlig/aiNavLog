//! Persistent maintenance records. Dates are local calendar dates, hours are manual.
use super::{storage, ObservationStore};
use ainavlog_data_model::AppResult;
use rusqlite::params;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Equipment {
    pub id: String,
    pub name: String,
    pub system: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub category: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub model: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub serial_number: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub make: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub manufactured_date: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub installed_date: String,
}
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ServiceEntry {
    pub id: String,
    pub equipment_id: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub system: Option<String>,
    pub date: String,
    pub kind: String,
    pub description: String,
    pub provider: String,
    pub hours: Option<f64>,
    pub parts: String,
    pub cost_minor: Option<i64>,
    pub currency: String,
    pub reference: String,
    pub notes: String,
    pub next_date: Option<String>,
    pub next_hours: Option<f64>,
}
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SavedEntry {
    #[serde(flatten)]
    pub entry: ServiceEntry,
    pub created_at: i64,
}
#[derive(Serialize)]
pub struct Snapshot {
    pub equipment: Vec<Equipment>,
    pub entries: Vec<SavedEntry>,
}
fn text(value: &str, max: usize, required: bool) -> bool {
    value.len() <= max && (!required || !value.trim().is_empty()) && !value.contains('\0')
}
pub fn valid_date(value: &str) -> bool {
    let b = value.as_bytes();
    if b.len() != 10
        || b[4] != b'-'
        || b[7] != b'-'
        || b.iter()
            .enumerate()
            .any(|(i, c)| i != 4 && i != 7 && !c.is_ascii_digit())
    {
        return false;
    }
    let year = value[0..4].parse::<u32>().unwrap_or(0);
    let month = value[5..7].parse::<usize>().unwrap_or(0);
    let day = value[8..10].parse::<u32>().unwrap_or(0);
    let leap = year % 4 == 0 && (year % 100 != 0 || year % 400 == 0);
    let days = [
        0,
        31,
        if leap { 29 } else { 28 },
        31,
        30,
        31,
        30,
        31,
        31,
        30,
        31,
        30,
        31,
    ];
    (1900..=9999).contains(&year) && (1..=12).contains(&month) && day > 0 && day <= days[month]
}
impl Equipment {
    pub fn validate(&self) -> AppResult<()> {
        if !text(&self.id, 80, true)
            || !text(&self.name, 120, true)
            || !text(&self.category, 80, false)
            || !text(&self.model, 120, false)
            || !text(&self.serial_number, 120, false)
            || !text(&self.make, 120, false)
            || (!self.manufactured_date.is_empty() && !valid_date(&self.manufactured_date))
            || (!self.installed_date.is_empty() && !valid_date(&self.installed_date))
            || !matches!(self.system.as_str(), "engine" | "electrical" | "both")
        {
            return Err(storage("invalid equipment"));
        }
        Ok(())
    }
}
impl ServiceEntry {
    pub fn validate(&self) -> AppResult<()> {
        if !text(&self.id, 80, true)
            || self
                .system
                .as_ref()
                .is_some_and(|s| !matches!(s.as_str(), "engine" | "electrical"))
            || !text(&self.equipment_id, 80, true)
            || !valid_date(&self.date)
            || !matches!(
                self.kind.as_str(),
                "Service" | "Inspection" | "Repair" | "Replacement"
            )
            || !text(&self.description, 2000, true)
            || !text(&self.provider, 200, false)
            || !text(&self.parts, 2000, false)
            || !text(&self.reference, 200, false)
            || !text(&self.notes, 4000, false)
            || self
                .hours
                .is_some_and(|h| !h.is_finite() || !(0.0..=1e9).contains(&h))
            || self.next_hours.is_some_and(|h| {
                !h.is_finite()
                    || !(0.0..=1e9).contains(&h)
                    || self.hours.is_some_and(|current| h <= current)
            })
            || self
                .next_date
                .as_ref()
                .is_some_and(|d| !valid_date(d) || d < &self.date)
            || self
                .cost_minor
                .is_some_and(|c| !(0..=999_999_999_999).contains(&c))
            || !self.currency.is_empty()
                && (self.currency.len() != 3
                    || !self.currency.bytes().all(|c| c.is_ascii_uppercase()))
            || self.cost_minor.is_some() && self.currency.is_empty()
        {
            return Err(storage(
                "invalid service record; check dates, hours and cost/currency",
            ));
        }
        Ok(())
    }
}
impl ObservationStore {
    pub fn maintenance_snapshot(&self) -> AppResult<Snapshot> {
        let mut equipment_query = self
            .connection
            .prepare("SELECT e.id,e.name,e.system,COALESCE(d.category,''),COALESCE(d.model,''),COALESCE(d.serial_number,''),COALESCE(d.make,''),COALESCE(d.manufactured_date,''),COALESCE(d.installed_date,'') FROM maintenance_equipment e LEFT JOIN maintenance_equipment_details d ON d.equipment_id=e.id ORDER BY e.name,e.id")
            .map_err(storage)?;
        let equipment = equipment_query
            .query_map([], |r| {
                Ok(Equipment {
                    id: r.get(0)?,
                    name: r.get(1)?,
                    system: r.get(2)?,
                    category: r.get(3)?,
                    model: r.get(4)?,
                    serial_number: r.get(5)?,
                    make: r.get(6)?,
                    manufactured_date: r.get(7)?,
                    installed_date: r.get(8)?,
                })
            })
            .map_err(storage)?
            .collect::<Result<Vec<_>, _>>()
            .map_err(storage)?;
        let mut query=self.connection.prepare("SELECT body,created_at FROM maintenance_entries ORDER BY service_date DESC,created_at DESC,id DESC LIMIT 10001").map_err(storage)?;
        let rows = query
            .query_map([], |r| Ok((r.get::<_, String>(0)?, r.get::<_, i64>(1)?)))
            .map_err(storage)?;
        let mut entries = Vec::new();
        for row in rows {
            let (body, created_at) = row.map_err(storage)?;
            entries.push(SavedEntry {
                entry: serde_json::from_str(&body).map_err(storage)?,
                created_at,
            });
        }
        if entries.len() > 10000 {
            return Err(storage(
                "maintenance history exceeds current display limit; no records omitted silently",
            ));
        }
        Ok(Snapshot { equipment, entries })
    }
    pub fn save_equipment(&self, equipment: &Equipment) -> AppResult<()> {
        equipment.validate()?;
        let tx = self.connection.unchecked_transaction().map_err(storage)?;
        tx.execute("INSERT INTO maintenance_equipment(id,name,system) VALUES (?1,?2,?3) ON CONFLICT(id) DO NOTHING",params![equipment.id,equipment.name,equipment.system]).map_err(storage)?;
        tx.execute("INSERT INTO maintenance_equipment_details(equipment_id,category,model,serial_number,make,manufactured_date,installed_date) VALUES(?1,?2,?3,?4,?5,?6,?7) ON CONFLICT(equipment_id) DO NOTHING",params![equipment.id,equipment.category,equipment.model,equipment.serial_number,equipment.make,equipment.manufactured_date,equipment.installed_date]).map_err(storage)?;
        let saved = tx.query_row("SELECT e.name,e.system,d.category,d.model,d.serial_number,d.make,d.manufactured_date,d.installed_date FROM maintenance_equipment e JOIN maintenance_equipment_details d ON e.id=d.equipment_id WHERE e.id=?1",[&equipment.id],|r|Ok((r.get::<_,String>(0)?,r.get::<_,String>(1)?,r.get::<_,String>(2)?,r.get::<_,String>(3)?,r.get::<_,String>(4)?,r.get::<_,String>(5)?,r.get::<_,String>(6)?,r.get::<_,String>(7)?))).map_err(storage)?;
        if saved
            != (
                equipment.name.clone(),
                equipment.system.clone(),
                equipment.category.clone(),
                equipment.model.clone(),
                equipment.serial_number.clone(),
                equipment.make.clone(),
                equipment.manufactured_date.clone(),
                equipment.installed_date.clone(),
            )
        {
            return Err(storage("equipment ID already belongs to another item"));
        }
        tx.commit().map_err(storage)
    }
    /// Compare the original equipment details before writing. Keep the identity,
    /// system memberships and history intact, including on a retried save.
    pub fn edit_engine_equipment(
        &self,
        original: &Equipment,
        updated: &Equipment,
    ) -> AppResult<()> {
        updated.validate()?;
        if original.id != updated.id
            || original.name != updated.name
            || original.system != updated.system
            || !matches!(updated.system.as_str(), "engine" | "both")
        {
            return Err(storage("Cannot change equipment identity"));
        }
        let tx = self.connection.unchecked_transaction().map_err(storage)?;
        let saved = self
            .maintenance_snapshot()?
            .equipment
            .into_iter()
            .find(|item| item.id == original.id)
            .ok_or_else(|| storage("Unknown engine equipment"))?;
        if saved != *original && saved != *updated {
            return Err(storage("Equipment changed. Refresh records and try again."));
        }
        tx.execute(
            "INSERT INTO maintenance_equipment_details(equipment_id,category,model,serial_number,make,manufactured_date,installed_date)
             VALUES(?1,?2,?3,?4,?5,?6,?7) ON CONFLICT(equipment_id) DO UPDATE SET
             category=excluded.category,model=excluded.model,serial_number=excluded.serial_number,
             make=excluded.make,manufactured_date=excluded.manufactured_date,installed_date=excluded.installed_date",
            params![updated.id,updated.category,updated.model,updated.serial_number,updated.make,updated.manufactured_date,updated.installed_date],
        ).map_err(storage)?;
        tx.commit().map_err(storage)
    }
    pub fn save_service(&self, entry: &ServiceEntry) -> AppResult<()> {
        entry.validate()?;
        if let Some(system) = &entry.system {
            let equipment_system: String = self
                .connection
                .query_row(
                    "SELECT system FROM maintenance_equipment WHERE id=?1",
                    [&entry.equipment_id],
                    |r| r.get(0),
                )
                .map_err(storage)?;
            if equipment_system != "both" && equipment_system != *system {
                return Err(storage(
                    "equipment does not belong to the selected maintenance log",
                ));
            }
        }
        let body = serde_json::to_string(entry).map_err(storage)?;
        let now = super::unix_millis(std::time::SystemTime::now())?;
        self.connection.execute("INSERT INTO maintenance_entries(id,equipment_id,service_date,created_at,body) VALUES (?1,?2,?3,?4,?5) ON CONFLICT(id) DO NOTHING",params![entry.id,entry.equipment_id,entry.date,now,body]).map_err(storage)?;
        let saved: String = self
            .connection
            .query_row(
                "SELECT body FROM maintenance_entries WHERE id=?1",
                [&entry.id],
                |r| r.get(0),
            )
            .map_err(storage)?;
        if saved != body {
            return Err(storage("service ID already belongs to another record"));
        }
        Ok(())
    }
}

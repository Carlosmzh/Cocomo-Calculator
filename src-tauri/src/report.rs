use std::path::{Path, PathBuf};

use serde_json::{Map, Value};
use typst::foundations::{Array, Dict, IntoValue, Value as TypstValue};
use typst_as_lib::TypstEngine;

const REPORT_TEMPLATE: &str = include_str!("../report/report.typ");
const REGULAR_FONT: &[u8] = include_bytes!("../report/assets/LibertinusSerif-Regular.otf");
const BOLD_FONT: &[u8] = include_bytes!("../report/assets/LibertinusSerif-Bold.otf");
const MAX_PAYLOAD_BYTES: usize = 1_000_000;
const MAX_TEXT_CHARS: usize = 30_000;
const FALLBACK_FONT_COUNT: usize = 2;

/// Carga las fuentes para compilar la plantilla.
///
/// Las fuentes Libertinus embebidas se incluyen siempre como fallback. Además,
/// se intentan cargar en tiempo de ejecución las variantes de Times New Roman
/// disponibles en el sistema; cualquier archivo ausente, ilegible o vacío se
/// ignora sin interrumpir la generación del informe.
fn load_fonts() -> Vec<Vec<u8>> {
  let mut fonts = Vec::with_capacity(FALLBACK_FONT_COUNT + 4);
  fonts.push(REGULAR_FONT.to_vec());
  fonts.push(BOLD_FONT.to_vec());
  for path in times_new_roman_paths() {
    if let Some(bytes) = read_non_empty_file(&path) {
      fonts.push(bytes);
    }
  }
  fonts
}

fn times_new_roman_paths() -> Vec<PathBuf> {
  #[cfg(windows)]
  {
    const WINDOWS_FONT_FILES: [&str; 4] = ["times.ttf", "timesbd.ttf", "timesi.ttf", "timesbi.ttf"];
    let windows_dir = std::env::var_os("WINDIR")
      .filter(|value| !value.is_empty())
      .map(PathBuf::from)
      .unwrap_or_else(|| PathBuf::from(r"C:\Windows"));
    let fonts_dir = windows_dir.join("Fonts");
    WINDOWS_FONT_FILES
      .iter()
      .map(|file| fonts_dir.join(file))
      .collect()
  }
  #[cfg(not(windows))]
  {
    let mut paths = Vec::new();
    for file in [
      "Times_New_Roman.ttf",
      "Times_New_Roman_Bold.ttf",
      "Times_New_Roman_Italic.ttf",
      "Times_New_Roman_Bold_Italic.ttf",
    ] {
      paths.push(PathBuf::from("/usr/share/fonts/truetype/msttcorefonts").join(file));
    }
    for file in [
      "Times New Roman.ttf",
      "Times New Roman Bold.ttf",
      "Times New Roman Italic.ttf",
      "Times New Roman Bold Italic.ttf",
    ] {
      paths.push(PathBuf::from("/Library/Fonts").join(file));
    }
    paths
  }
}

fn read_non_empty_file(path: &Path) -> Option<Vec<u8>> {
  let bytes = std::fs::read(path).ok()?;
  if bytes.is_empty() { None } else { Some(bytes) }
}

#[tauri::command]
pub fn generate_report(payload: Value) -> Result<Vec<u8>, String> {
  let payload_size = payload.to_string().len();
  if payload_size > MAX_PAYLOAD_BYTES {
    return Err("El contenido del informe excede el límite permitido.".into());
  }

  validate_payload(&payload)?;
  let inputs = json_object_to_typst(
    payload
      .as_object()
      .ok_or_else(|| "El payload debe ser un objeto JSON.".to_owned())?,
  )?;

  let engine = TypstEngine::builder()
    .main_file(REPORT_TEMPLATE)
    .fonts(load_fonts())
    .build();
  let document = engine
    .compile_with_input(inputs)
    .output
    .map_err(|error| format!("No se pudo compilar la plantilla del informe: {error}"))?;

  typst_pdf::pdf(&document, &Default::default())
    .map(|pdf| pdf.to_vec())
    .map_err(|error| format!("No se pudo exportar el informe a PDF: {error:?}"))
}

fn validate_payload(payload: &Value) -> Result<(), String> {
  let root = object_at(payload, "payload")?;
  let project = object_at(required(root, "project", "payload")?, "project")?;
  let result = object_at(required(root, "result", "payload")?, "result")?;

  let notes = string_at(required(root, "notes", "payload")?, "notes")?;
  if notes.chars().count() > MAX_TEXT_CHARS {
    return Err("El campo notes excede el límite de 30.000 caracteres.".into());
  }
  let generated_at = string_at(required(root, "generatedAt", "payload")?, "generatedAt")?;
  if !looks_like_iso8601(generated_at) {
    return Err("generatedAt debe ser una fecha ISO-8601.".into());
  }

  string_at(required(project, "name", "project")?, "project.name")?;
  let sizing_method = string_at(
    required(project, "sizingMethod", "project")?,
    "project.sizingMethod",
  )?;
  if !["SLOC", "UFP"].contains(&sizing_method) {
    return Err("project.sizingMethod debe ser SLOC o UFP.".into());
  }
  string_at(
    required(project, "currency", "project")?,
    "project.currency",
  )?;
  for field in [
    "newKsloc",
    "languageRatio",
    "revlPct",
    "hoursPerPM",
    "laborRatePerHour",
  ] {
    number_at(
      required(project, field, "project")?,
      &format!("project.{field}"),
    )?;
  }

  let counts = object_at(
    required(project, "ufpCounts", "project")?,
    "project.ufpCounts",
  )?;
  for category in ["ilf", "eif", "ei", "eo", "eq"] {
    let group = object_at(
      required(counts, category, "project.ufpCounts")?,
      &format!("project.ufpCounts.{category}"),
    )?;
    for complexity in ["low", "avg", "high"] {
      number_at(
        required(group, complexity, "project.ufpCounts")?,
        &format!("project.ufpCounts.{category}.{complexity}"),
      )?;
    }
  }

  let reuse = object_at(required(project, "reuse", "project")?, "project.reuse")?;
  for field in ["adaptedKsloc", "dm", "cm", "im", "aa", "su", "unfm", "at"] {
    number_at(
      required(reuse, field, "project.reuse")?,
      &format!("project.reuse.{field}"),
    )?;
  }
  for (field, keys) in [
    (
      "scaleFactors",
      &["PREC", "FLEX", "RESL", "TEAM", "PMAT"][..],
    ),
    (
      "costDrivers",
      &[
        "RELY", "DATA", "CPLX", "RUSE", "DOCU", "TIME", "STOR", "PVOL", "ACAP", "PCAP", "PCON",
        "APEX", "PLEX", "LTEX", "TOOL", "SITE", "SCED",
      ][..],
    ),
  ] {
    let ratings = object_at(
      required(project, field, "project")?,
      &format!("project.{field}"),
    )?;
    for key in keys {
      let rating = string_at(
        required(ratings, key, &format!("project.{field}"))?,
        &format!("project.{field}.{key}"),
      )?;
      if !["VL", "L", "N", "H", "VH", "XH"].contains(&rating) {
        return Err(format!(
          "Calificación no reconocida en project.{field}.{key}."
        ));
      }
    }
  }

  for field in [
    "sizeKsloc",
    "newKsloc",
    "equivalentKsloc",
    "revlKsloc",
    "ufp",
    "slocFromUfp",
    "adaptedKsloc",
    "aaf",
    "aam",
    "autoEffortPM",
    "exponentE",
    "exponentF",
    "eaf",
    "nominalEffortPM",
    "totalEffortPM",
    "scheduleMonths",
    "averageStaff",
    "totalHours",
    "totalCost",
  ] {
    number_at(
      required(result, field, "result")?,
      &format!("result.{field}"),
    )?;
  }

  for (field, keys) in [
    (
      "scaleFactorValues",
      &["PREC", "FLEX", "RESL", "TEAM", "PMAT"][..],
    ),
    (
      "driverMultipliers",
      &[
        "RELY", "DATA", "CPLX", "RUSE", "DOCU", "TIME", "STOR", "PVOL", "ACAP", "PCAP", "PCON",
        "APEX", "PLEX", "LTEX", "TOOL", "SITE", "SCED",
      ][..],
    ),
  ] {
    let values = object_at(
      required(result, field, "result")?,
      &format!("result.{field}"),
    )?;
    for key in keys {
      number_at(
        required(values, key, &format!("result.{field}"))?,
        &format!("result.{field}.{key}"),
      )?;
    }
  }

  let sced = object_at(required(result, "sced", "result")?, "result.sced")?;
  let sced_rating = string_at(
    required(sced, "rating", "result.sced")?,
    "result.sced.rating",
  )?;
  if !["VL", "L", "N", "H", "VH", "XH"].contains(&sced_rating) {
    return Err("result.sced.rating contiene una calificación desconocida.".into());
  }
  for field in ["multiplier", "schedulePct"] {
    number_at(
      required(sced, field, "result.sced")?,
      &format!("result.sced.{field}"),
    )?;
  }

  let phases = array_at(required(result, "phases", "result")?, "result.phases")?;
  if phases.len() != 4 {
    return Err("result.phases debe contener las cuatro fases del modelo.".into());
  }
  let expected_phase_keys = ["inception", "elaboration", "construction", "transition"];
  let expected_activity_keys = [
    "management",
    "environmentCm",
    "requirements",
    "design",
    "implementation",
    "assessment",
    "deployment",
  ];
  for (index, phase) in phases.iter().enumerate() {
    let path = format!("result.phases[{index}]");
    let phase = object_at(phase, &path)?;
    let phase_key = string_at(required(phase, "key", &path)?, &format!("{path}.key"))?;
    if phase_key != expected_phase_keys[index] {
      return Err(
        "result.phases debe usar el orden Inicio, Elaboración, Construcción y Transición.".into(),
      );
    }
    string_at(required(phase, "name", &path)?, &format!("{path}.name"))?;
    for field in [
      "effortPct",
      "effortPM",
      "schedulePct",
      "scheduleMonths",
      "avgStaff",
      "cost",
    ] {
      number_at(required(phase, field, &path)?, &format!("{path}.{field}"))?;
    }
    let activities = array_at(
      required(phase, "activities", &path)?,
      &format!("{path}.activities"),
    )?;
    if activities.len() != 7 {
      return Err(format!(
        "{path}.activities debe contener las siete actividades WBS."
      ));
    }
    for (activity_index, activity) in activities.iter().enumerate() {
      let activity_path = format!("{path}.activities[{activity_index}]");
      let activity = object_at(activity, &activity_path)?;
      let activity_key = string_at(
        required(activity, "key", &activity_path)?,
        &format!("{activity_path}.key"),
      )?;
      if activity_key != expected_activity_keys[activity_index] {
        return Err(format!(
          "{activity_path}.key no coincide con el orden WBS esperado."
        ));
      }
      string_at(
        required(activity, "name", &activity_path)?,
        &format!("{activity_path}.name"),
      )?;
      for field in ["pct", "effortPM"] {
        number_at(
          required(activity, field, &activity_path)?,
          &format!("{activity_path}.{field}"),
        )?;
      }
    }
  }

  let warnings = array_at(required(result, "warnings", "result")?, "result.warnings")?;
  if warnings.len() > 100 {
    return Err("result.warnings excede el límite permitido.".into());
  }
  for (index, warning) in warnings.iter().enumerate() {
    let path = format!("result.warnings[{index}]");
    let warning = object_at(warning, &path)?;
    for field in ["severity", "field", "message"] {
      let value = string_at(required(warning, field, &path)?, &format!("{path}.{field}"))?;
      if field == "message" && value.chars().count() > MAX_TEXT_CHARS {
        return Err(format!("{path}.message excede el límite permitido."));
      }
      if field == "severity" && !["error", "warning"].contains(&value) {
        return Err(format!("{path}.severity debe ser error o warning."));
      }
    }
  }
  Ok(())
}

fn looks_like_iso8601(value: &str) -> bool {
  let bytes = value.as_bytes();
  if bytes.len() < 20
    || bytes.len() > 80
    || bytes.get(4) != Some(&b'-')
    || bytes.get(7) != Some(&b'-')
    || !matches!(bytes.get(10), Some(b'T' | b't'))
    || bytes.get(13) != Some(&b':')
    || bytes.get(16) != Some(&b':')
    || !digits(&bytes[0..4])
    || !digits(&bytes[5..7])
    || !digits(&bytes[8..10])
    || !digits(&bytes[11..13])
    || !digits(&bytes[14..16])
    || !digits(&bytes[17..19])
  {
    return false;
  }

  let month = two_digits(&bytes[5..7]);
  let day = two_digits(&bytes[8..10]);
  let hour = two_digits(&bytes[11..13]);
  let minute = two_digits(&bytes[14..16]);
  let second = two_digits(&bytes[17..19]);
  if !(1..=12).contains(&month)
    || !(1..=31).contains(&day)
    || hour > 23
    || minute > 59
    || second > 60
  {
    return false;
  }

  let mut timezone_start = 19;
  if bytes.get(timezone_start) == Some(&b'.') {
    timezone_start += 1;
    let fraction_start = timezone_start;
    while bytes.get(timezone_start).is_some_and(u8::is_ascii_digit) {
      timezone_start += 1;
    }
    if timezone_start == fraction_start {
      return false;
    }
  }

  match bytes.get(timezone_start..) {
    Some([b'Z' | b'z']) => true,
    Some([sign, hour_tens, hour_ones, b':', minute_tens, minute_ones])
      if matches!(sign, b'+' | b'-')
        && digits(&[*hour_tens, *hour_ones])
        && digits(&[*minute_tens, *minute_ones]) =>
    {
      two_digits(&[*hour_tens, *hour_ones]) <= 23 && two_digits(&[*minute_tens, *minute_ones]) <= 59
    }
    _ => false,
  }
}

fn digits(value: &[u8]) -> bool {
  value.iter().all(u8::is_ascii_digit)
}

fn two_digits(value: &[u8]) -> u8 {
  (value[0] - b'0') * 10 + (value[1] - b'0')
}

fn required<'a>(
  object: &'a Map<String, Value>,
  key: &str,
  path: &str,
) -> Result<&'a Value, String> {
  object
    .get(key)
    .ok_or_else(|| format!("Falta el campo obligatorio {path}.{key}."))
}

fn object_at<'a>(value: &'a Value, path: &str) -> Result<&'a Map<String, Value>, String> {
  value
    .as_object()
    .ok_or_else(|| format!("{path} debe ser un objeto."))
}

fn array_at<'a>(value: &'a Value, path: &str) -> Result<&'a Vec<Value>, String> {
  value
    .as_array()
    .ok_or_else(|| format!("{path} debe ser una lista."))
}

fn number_at(value: &Value, path: &str) -> Result<f64, String> {
  value
    .as_f64()
    .filter(|number| number.is_finite())
    .ok_or_else(|| format!("{path} debe ser un número finito."))
}

fn string_at<'a>(value: &'a Value, path: &str) -> Result<&'a str, String> {
  let string = value
    .as_str()
    .ok_or_else(|| format!("{path} debe ser texto."))?;
  if string.chars().count() > MAX_TEXT_CHARS {
    return Err(format!("{path} excede el límite permitido."));
  }
  Ok(string)
}

fn json_object_to_typst(value: &Map<String, Value>) -> Result<Dict, String> {
  value
    .iter()
    .map(|(key, value)| Ok((key.as_str().into(), json_to_typst(value)?)))
    .collect()
}

fn json_to_typst(value: &Value) -> Result<TypstValue, String> {
  match value {
    Value::Null => Ok(TypstValue::None),
    Value::Bool(value) => Ok(value.into_value()),
    Value::Number(value) => value
      .as_f64()
      .filter(|number| number.is_finite())
      .map(IntoValue::into_value)
      .ok_or_else(|| "Se encontró un número no válido en el payload.".into()),
    Value::String(value) => Ok(value.as_str().into_value()),
    Value::Array(values) => values
      .iter()
      .map(json_to_typst)
      .collect::<Result<Vec<_>, _>>()
      .map(|values| TypstValue::Array(Array::from(values.as_slice()))),
    Value::Object(values) => json_object_to_typst(values).map(TypstValue::Dict),
  }
}

#[cfg(test)]
mod tests {
  use super::*;
  use serde_json::json;

  fn sample_payload() -> Value {
    let activities = [
      ("management", "Gestión"),
      ("environmentCm", "Entorno / CM"),
      ("requirements", "Requisitos"),
      ("design", "Diseño"),
      ("implementation", "Implementación"),
      ("assessment", "Evaluación"),
      ("deployment", "Despliegue"),
    ]
    .into_iter()
    .map(|(key, name)| json!({"key": key, "name": name, "pct": 10.0, "effortPM": 1.0}))
    .collect::<Vec<_>>();
    let phases = [
      ("inception", "Inicio"),
      ("elaboration", "Elaboración"),
      ("construction", "Construcción"),
      ("transition", "Transición"),
    ]
    .into_iter()
    .map(|(key, name)| {
      json!({
          "key": key,
          "name": name,
          "effortPct": 25.0,
          "effortPM": 10.0,
          "schedulePct": 25.0,
          "scheduleMonths": 2.0,
          "avgStaff": 5.0,
          "cost": 1000.0,
          "activities": activities
      })
    })
    .collect::<Vec<_>>();
    json!({
        "project": {
            "name": "Proyecto de prueba",
            "sizingMethod": "SLOC",
            "newKsloc": 10.0,
            "ufpCounts": {
                "ilf": {"low": 1, "avg": 2, "high": 3},
                "eif": {"low": 1, "avg": 2, "high": 3},
                "ei": {"low": 1, "avg": 2, "high": 3},
                "eo": {"low": 1, "avg": 2, "high": 3},
                "eq": {"low": 1, "avg": 2, "high": 3}
            },
            "languageRatio": 53.0,
            "reuse": {"adaptedKsloc": 1.0, "dm": 20.0, "cm": 20.0, "im": 20.0, "aa": 0.0, "su": 10.0, "unfm": 0.0, "at": 0.0},
            "revlPct": 10.0,
            "scaleFactors": {"PREC": "N", "FLEX": "N", "RESL": "N", "TEAM": "N", "PMAT": "N"},
            "costDrivers": {
                "RELY": "N", "DATA": "N", "CPLX": "N", "RUSE": "N", "DOCU": "N",
                "TIME": "N", "STOR": "N", "PVOL": "N", "ACAP": "N", "PCAP": "N",
                "PCON": "N", "APEX": "N", "PLEX": "N", "LTEX": "N", "TOOL": "N",
                "SITE": "N", "SCED": "H"
            },
            "hoursPerPM": 152.0,
            "laborRatePerHour": 50.0,
            "currency": "USD"
        },
        "result": {
            "sizeKsloc": 10.0, "newKsloc": 10.0, "equivalentKsloc": 0.1,
            "revlKsloc": 1.01, "ufp": 100.0, "slocFromUfp": 5300.0,
            "adaptedKsloc": 1.0, "aaf": 20.0, "aam": 0.2, "autoEffortPM": 0.0,
            "exponentE": 1.0, "exponentF": 0.3, "eaf": 1.0,
            "nominalEffortPM": 30.0, "totalEffortPM": 30.0,
            "scheduleMonths": 4.0, "averageStaff": 7.5, "totalHours": 4560.0,
            "totalCost": 228000.0,
            "scaleFactorValues": {"PREC": 3.72, "FLEX": 3.04, "RESL": 4.24, "TEAM": 3.29, "PMAT": 4.68},
            "driverMultipliers": {
                "RELY": 1, "DATA": 1, "CPLX": 1, "RUSE": 1, "DOCU": 1, "TIME": 1,
                "STOR": 1, "PVOL": 1, "ACAP": 1, "PCAP": 1, "PCON": 1, "APEX": 1,
                "PLEX": 1, "LTEX": 1, "TOOL": 1, "SITE": 1, "SCED": 1
            },
            "sced": {"rating": "H", "multiplier": 1.0, "schedulePct": 130.0},
            "phases": phases,
            "warnings": [{"severity": "warning", "field": "size", "message": "Aviso de prueba"}]
        },
        "notes": "Notas del proyecto",
        "generatedAt": "2026-12-19T05:00:00Z"
    })
  }

  #[test]
  fn load_fonts_always_includes_embedded_libertinus_fallbacks() {
    let fonts = load_fonts();
    assert!(fonts.len() >= FALLBACK_FONT_COUNT);
    assert_eq!(fonts[0].as_slice(), REGULAR_FONT);
    assert_eq!(fonts[1].as_slice(), BOLD_FONT);
  }

  #[test]
  fn read_non_empty_file_ignores_missing_and_empty_files() {
    assert!(read_non_empty_file(Path::new("no-existe-esta-fuente.ttf")).is_none());
    let empty_path = std::env::temp_dir().join(format!("cocomo-empty-font-{}.ttf", std::process::id()));
    std::fs::write(&empty_path, b"").expect("temp file should be writable");
    assert!(read_non_empty_file(&empty_path).is_none());
    let _ = std::fs::remove_file(&empty_path);
  }

  #[test]
  fn generates_an_offline_pdf_from_structured_input() {
    let pdf = generate_report(sample_payload()).expect("valid payload should compile");
    assert!(pdf.starts_with(b"%PDF-"));
    assert!(pdf.len() > 5_000);
  }

  #[test]
  fn rejects_missing_or_malformed_contract_fields() {
    let error = generate_report(
      json!({"project": {}, "result": {}, "notes": "", "generatedAt": "2026-01-01T00:00:00Z"}),
    )
    .expect_err("missing fields should be rejected");
    assert!(error.contains("project.name"));
  }

  #[test]
  fn validates_iso8601_timestamps() {
    assert!(looks_like_iso8601("2026-12-19T05:00:00.123-04:00"));
    assert!(!looks_like_iso8601("abcd-ef-ghTxy:00:00Z"));
  }
}

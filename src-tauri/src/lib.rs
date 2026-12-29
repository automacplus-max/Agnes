use std::{fs,io::Write,path::PathBuf,sync::Mutex};
#[derive(Default)]
struct Session(Mutex<Option<(PathBuf,fs::File)>>);

#[tauri::command]
fn open_space(state:tauri::State<Session>)->Result<String,String>{
    let root=std::env::current_exe().map_err(|e|e.to_string())?
        .parent().ok_or("Sin directorio")?.to_owned();
    let mut session=state.0.lock().map_err(|_|"Sesión ocupada")?;
    if session.is_none(){
        let lock=fs::OpenOptions::new().create(true).write(true).truncate(false)
            .open(root.join("Octopus.lock")).map_err(|e|e.to_string())?;
        fs2::FileExt::try_lock_exclusive(&lock).map_err(|_|"Octopus ya está abierto en esta carpeta")?;
        *session=Some((root.clone(),lock));
    }
    let file=root.join("Octopus.vault");
    match fs::read_to_string(file){
        Ok(s) if !s.is_empty()=>Ok(s),
        Ok(_)=>Err("Archivo vacío. Recupera una copia.".into()),
        Err(e) if e.kind()==std::io::ErrorKind::NotFound=>Ok(String::new()),
        Err(e)=>Err(e.to_string())
    }
}
#[tauri::command]
fn present(state:tauri::State<Session>)->bool{
    state.0.lock().ok().and_then(|s|s.as_ref().map(|(p,f)|f.metadata().is_ok()&&p.join("Octopus.lock").exists()&&p.join("Octopus.vault").exists())).unwrap_or(false)
}
#[tauri::command]
fn write_space(state:tauri::State<Session>,payload:String)->Result<(),String>{
    let session=state.0.lock().map_err(|_|"Sesión ocupada")?;
    let (root,lock)=session.as_ref().ok_or("Espacio cerrado")?;
    lock.metadata().map_err(|_|"Unidad desconectada")?;
    let mut tmp=tempfile::NamedTempFile::new_in(root).map_err(|e|e.to_string())?;
    tmp.write_all(payload.as_bytes()).and_then(|_|tmp.as_file().sync_all()).map_err(|e|e.to_string())?;
    tmp.persist(root.join("Octopus.vault")).map_err(|e|e.to_string())?;
    Ok(())
}
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(Session::default())
        .invoke_handler(tauri::generate_handler![open_space,write_space,present])
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .run(tauri::generate_context!())
        .expect("error while running OCTOPUS");
}

'use client';
import {useEffect, useState} from 'react';
import styles from './SharedAssetPhotoDialog.module.css';

type UploadedPhoto = {id:string; name:string; url:string};

export default function UploadedLicencePhotos({endpoint,revision,busy,onDelete}:{
  endpoint:string; revision:number; busy:boolean; onDelete:(id:string)=>Promise<boolean>;
}) {
  const [photos,setPhotos] = useState<UploadedPhoto[]>();
  const [error,setError] = useState('');
  const [attempt,setAttempt] = useState(0);
  const [preview,setPreview] = useState<string>();
  const [confirm,setConfirm] = useState<string>();

  useEffect(() => {
    const controller = new AbortController();
    setPhotos(undefined);
    setError('');
    async function load() {
      const response = await fetch(endpoint,{cache:'no-store',signal:controller.signal});
      const data = await response.json();
      if (!response.ok) throw Error(data.error || 'Could not load your photos.');
      if (!controller.signal.aborted) setPhotos(data.photos);
    }
    load().catch(() => {
      if (!controller.signal.aborted) setError('Could not load your photos.');
    });
    return () => controller.abort();
  },[endpoint,revision,attempt]);

  async function remove(id:string) {
    if (await onDelete(id)) {
      setPhotos(current => current?.filter(photo => photo.id !== id));
      setConfirm(undefined);
      if (preview === id) setPreview(undefined);
    }
  }

  return <section className={styles.uploads} aria-label="Your uploaded photos">
    <h3>Your uploaded photos</h3>
    {error ? <p role="alert">{error} <button type="button" onClick={()=>setAttempt(value=>value+1)}>Try again</button></p>
      : !photos ? <p className={styles.hint} role="status">Loading photos…</p>
      : !photos.length ? <p className={styles.hint}>You haven’t uploaded any photos to this asset yet.</p>
      : photos.map(photo => <div className={styles.upload} key={photo.id}>
          <div className={styles.uploadRow}>
            <button type="button" className={styles.previewSaved} aria-expanded={preview===photo.id}
              onClick={()=>setPreview(preview===photo.id ? undefined : photo.id)}>
              <img src={photo.url} alt=""/><span>{photo.name}</span>
            </button>
            {confirm!==photo.id && <button type="button" className={styles.remove} disabled={busy}
              aria-label={`Delete ${photo.name}`} onClick={()=>setConfirm(photo.id)}>Delete</button>}
          </div>
          {preview===photo.id && <img className={styles.fullPhoto} src={photo.url} alt={photo.name}/>}
          {confirm===photo.id && <div className={styles.confirm}>
            <span>Delete this photo from the asset?</span>
            <button type="button" disabled={busy} onClick={()=>setConfirm(undefined)}>Keep photo</button>
            <button type="button" className={styles.remove + ' appRedActionStrong'} disabled={busy} onClick={()=>void remove(photo.id)}>Delete photo</button>
          </div>}
        </div>)}
  </section>;
}

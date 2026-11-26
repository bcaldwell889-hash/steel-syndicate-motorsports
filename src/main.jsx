import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ConnectionNotice />
    <App />
  </StrictMode>,
)

function ConnectionNotice() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update) }
  }, [])
  return online ? null : <div role="status" style={{position:'fixed',bottom:0,left:0,right:0,zIndex:9999,background:'#f58220',color:'#171b1f',padding:12,textAlign:'center'}}>Offline — changes require a connection.</div>
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, {updateViaCache:'none'})
      registration.update().catch(console.warn)
    } catch (error) { console.warn('SSM service worker:', error) }
  })
}

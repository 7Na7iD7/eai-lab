export default function Fallback({ err, onRetry }: { err: string | null; onRetry: () => void }) {
  return (
    <div className="n3d-wrap">
      <div className="n3d-msg">
        <div>
          نمایش سه‌بعدی روی این دستگاه در دسترس نیست.
          <br />
          WebGL فعال نیست یا مرورگر آن را پشتیبانی نمی‌کند.
          {err ? <div style={{ direction: 'ltr', fontSize: 11 }}>{err}</div> : null}
          <br />
          <button onClick={onRetry}>تلاش دوباره</button>
        </div>
      </div>
    </div>
  )
}

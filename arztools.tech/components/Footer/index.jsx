import "./index.scss";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-line">
          <div className="footer-content">
            <div className="footer-copy-group">
              <p className="footer-copy">© 2025 Zeno Tools. Все права защищены.</p>
            </div>

            <div className="footer-socials">
              <a href="/links/vk" target="_blank" rel="noopener noreferrer" className="social-link" aria-label="VK">
                <img src="/footer-icons/vk.svg" alt="VK" className="icon" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

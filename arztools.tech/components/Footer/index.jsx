import "./index.scss";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-line">
          <div className="footer-content">
            <div className="footer-copy-group">
              <p className="footer-copy">© 2025 Arizona Tools. Все права защищены.</p>
              <p className="footer-copy">
                При поддержке{" "}
                <a href="https://arizona-rp.com/" target="_blank" rel="noopener noreferrer">
                  Arizona Games
                </a>
              </p>
            </div>

            <div className="footer-socials">
              <a href="/links/vk" target="_blank" rel="noopener noreferrer" className="social-link" aria-label="VK">
                <img src="/footer-icons/vk.svg" alt="VK" className="icon" />
              </a>
              <a
                href="/links/tg"
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                aria-label="Telegram"
              >
                <img src="/footer-icons/telegram.svg" alt="Telegram" className="icon" />
              </a>
              <a
                href="/links/ds"
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                aria-label="Discord"
              >
                <img src="/footer-icons/discord.svg" alt="Discord" className="icon" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

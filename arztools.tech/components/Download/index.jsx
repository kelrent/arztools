import "./index.scss";
import { Download } from "lucide-react";
import Button from "@/components/ui/Button";

export default function DownloadSection() {
  return (
    <section id="download" className="download">
      <div className="container">
        <div className="download-card">
          <div className="content-grid">
            <div className="text-block">
              <h2 className="title">Скачать Zeno Tools</h2>
              <p className="description">
                Сохраните ZenoTools.lua в папку moonloader. При входе на Arizona Swag
                введите ключ из личного кабинета.
              </p>
              <Button className="primary" icon={<Download size={20} />} text="Скачать для MoonLoader" href="/download" />
            </div>
            <div className="preview">
              <img src="/backgrounds/launcher.png" alt="Zeno Tools" className="image" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useEffect, useState, useRef } from "react";
import { motion, useInView } from "framer-motion";
import "./index.scss";

const YoutuberCard = ({ avatar, name, subscribers }) => (
  <div className="youtubers__card">
    <div className="youtubers__card-content">
      <img loading="lazy" src={avatar || "/placeholder.svg"} alt={name} className="youtubers__avatar" />
      <div>
        <h3 className="youtubers__name">{name}</h3>
        <p className="youtubers__subs">{subscribers}</p>
      </div>
    </div>
  </div>
);

function shuffle(array) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export default function YouTubersSection() {
  const [topRow, setTopRow] = useState([]);
  const [bottomRow, setBottomRow] = useState([]);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  useEffect(() => {
    fetch("/data/youtubers.json")
      .then((res) => res.json())
      .then((data) => {
        if (!Array.isArray(data) || data.length === 0) {
          throw new Error("JSON пуст или повреждён");
        }

        setTopRow(
          Array(5)
            .fill(0)
            .flatMap(() => shuffle(data))
        );
        setBottomRow(
          Array(5)
            .fill(0)
            .flatMap(() => shuffle(data))
        );
      })
      .catch((err) => console.error("Ошибка загрузки данных ютуберов:", err));
  }, []);

  return (
    <section id="youtubers" className="youtubers" ref={ref}>
      <motion.div
        initial={{ opacity: 0, y: 60 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="youtubers__container"
      >
        <div className="youtubers__header">
          <h2 className="youtubers__title">Нас выбирают популярные ютуберы</h2>
        </div>

        <div className="youtubers__slider-wrapper">
          <div className="youtubers__slider youtubers__slider--left">
            {topRow.map((yt, i) => (
              <YoutuberCard key={`left-${i}`} {...yt} />
            ))}
          </div>

          <div className="youtubers__slider youtubers__slider--right">
            {bottomRow.map((yt, i) => (
              <YoutuberCard key={`right-${i}`} {...yt} />
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  );
}

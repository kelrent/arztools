"use client";

import { motion, useAnimation, useInView } from "framer-motion";
import { useEffect, useRef } from "react";
import { Shield, Users, Handshake, Stars, CoinsIcon, Building2Icon } from "lucide-react";
import "./index.scss";

export default function FeaturesSection() {
  const features = [
    {
      icon: <Shield size={42} className="icon" />,
      title: "Новый уровень борьбы с нарушителями",
      description: "Множество систем обнаружения вредоносных действий и мониторинга игроков"
    },
    {
      icon: <Users size={42} className="icon" />,
      title: "Контроль над игроками",
      description:
        "Полный контроль над игроками, включая детальную статистику, историю действий и мониторинг активности"
    },
    {
      icon: <CoinsIcon size={42} className="icon" />,
      title: "Полностью бесплатно",
      description: "Никаких платных подписок и рекламы, это было, есть и будет нашей основоположной идеей"
    },
    {
      icon: <Stars size={42} className="icon" />,
      title: "Приятный интерфейс",
      description:
        "Наша команда попыталась сделать интерфейс как можно продуманнее и понятнее для повседневного использования"
    },
    {
      icon: <Handshake size={42} className="icon" />,
      title: "Официальная поддержка",
      description: "Мы уже более двух лет официально сотрудничаем с проектом Arizona Games"
    },
    {
      icon: <Building2Icon size={42} className="icon" />,
      title: "Большая экосистема",
      description:
        "Помимо скриптов, мы так же имеем свою админскую и лидерскую систему, а так же продвинутого бота в VK"
    }
  ];

  const controls = useAnimation();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-200px" });
  const xOffsets = [-20, 20, -20, 20, -20, 20];

  useEffect(() => {
    if (inView) {
      controls.start("visible");
    }
  }, [inView]);

  return (
    <section id="features" className="features" ref={ref}>
      <div className="container">
        <motion.div
          initial="hidden"
          animate={controls}
          variants={{
            hidden: { opacity: 0, y: 20 },
            visible: { opacity: 1, y: 0 }
          }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="section-header"
        >
          <h2>Наши особенности</h2>
        </motion.div>

        <div className="features-grid">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial="hidden"
              animate={controls}
              variants={{
                hidden: { opacity: 0, x: xOffsets[index] },
                visible: { opacity: 1, x: 0 }
              }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="feature-card"
            >
              <div className="card-content">
                <div className="icon-box">{feature.icon}</div>
                <div className="text">
                  <h3 className="feature-title">{feature.title}</h3>
                  <p className="feature-description">{feature.description}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

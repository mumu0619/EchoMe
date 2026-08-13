"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, X } from "lucide-react";

const guideItems = [
  {
    title: "回声人格",
    content:
      "从一次次真实回答中理解你的记忆、性格、关系模式与表达方式，让另一个你逐渐成形。",
  },
  {
    title: "回声档案",
    content:
      "把完成后的人格结果整理成完整的人格画像文档，你可以查看不同维度，也可以导出到本地，作为未来的个人 AI 档案。",
  },
  {
    title: "人生回信",
    content:
      "把困惑写成一封信，系统会基于你的回声档案，用另一个自己的视角给你一封私人定制的回信，并提炼心声与行动建议。",
  },
  {
    title: "平行小世界",
    content:
      "每天查看平行宇宙里的 TA 正在经历什么、心情如何、人生走到哪里，也可以给 TA 留言，并在第二天收到回应。",
  },
  {
    title: "人生分叉",
    content:
      "回到一个曾经认真犹豫过的选择，先还原当时的你，再让这个数字自我走向那条没有被选择的路。",
  },
];

export function EchoGuideButton() {
  const [open, setOpen] = useState(false);

  const dialog = typeof document !== "undefined"
    ? createPortal(
        <AnimatePresence>
          {open ? (
            <motion.div
              key="echo-guide-dialog"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="home-guide-overlay"
              onClick={() => setOpen(false)}
            >
              <motion.section
                initial={{ opacity: 0, y: 14, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.985 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="home-guide-dialog"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="home-guide-dialog__head">
                  <div>
                    <p className="home-guide-dialog__eyebrow">EchoMe Guide</p>
                    <h2>EchoMe 使用说明</h2>
                  </div>
                  <button
                    type="button"
                    aria-label="关闭 EchoMe 使用说明"
                    className="home-guide-dialog__close"
                    onClick={() => setOpen(false)}
                  >
                    <X className="size-4" />
                  </button>
                </div>

                <p className="home-guide-dialog__intro">
                  EchoMe 是一个由你的记忆、人格与选择组成的数字自我。你不断留下表达、经历与选择，它便逐渐理解你，并在回声档案、人生回信、平行小世界与人生分叉中继续存在。
                </p>

                <div className="home-guide-dialog__list">
                  {guideItems.map((item) => (
                    <div key={item.title} className="home-guide-dialog__item">
                      <h3>{item.title}</h3>
                      <p>{item.content}</p>
                    </div>
                  ))}
                </div>
              </motion.section>
            </motion.div>
          ) : null}
        </AnimatePresence>,
        document.body,
      )
    : null;

  return (
    <>
      <button
        type="button"
        className="home-guide-button"
        onClick={() => setOpen(true)}
      >
        <BookOpen className="size-4" />
        EchoMe 使用说明
      </button>

      {dialog}
    </>
  );
}

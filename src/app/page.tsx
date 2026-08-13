import { ArrowRight, Globe2, Sparkles } from "lucide-react";
import { EchoGuideButton } from "@/components/home/echo-guide-button";
import { HomeAuthLink } from "@/components/home/home-auth-link";
import { PlanetHeroVisual } from "@/components/home/planet-hero-visual";

export default function Home() {
  return (
    <section className="home-stage">
      <div className="home-gold-mist" />

      <div className="home-layout">
        <div className="home-copy">
          <div className="home-kicker">
            <Sparkles className="size-4" />
            一个由记忆、人格与选择组成的数字自我
          </div>

          <h1 className="home-title" aria-label="EchoMe，让另一个你，逐渐成形">
            <span className="home-title-main">EchoMe</span>
            <span className="home-title-sub">
              <span className="home-title-line" />
              让另一个你，逐渐成形
            </span>
          </h1>

          <p className="home-subtitle">
            通过你的表达、记忆、经历与选择，EchoMe 会逐渐理解你，
            <br />
            并形成一个能够记住你、回应你的数字自我。
          </p>

          <div className="home-description">
            <p>
              你留下的每一次回答，都会沉淀为人格、价值观、表达方式与人生经历。
            </p>
            <p>
              它们共同组成回声档案，也让另一个你能够写回信、继续生活，并走向那些没有被选择的可能。
            </p>
          </div>

          <div className="home-actions">
            <HomeAuthLink href="/echo-room" className="premium-button home-primary-button">
              开始形成 EchoMe
              <ArrowRight className="size-4" />
            </HomeAuthLink>
            <HomeAuthLink href="/world" className="ghost-button home-secondary-button">
              看看平行小世界
              <Globe2 className="size-4" />
            </HomeAuthLink>
          </div>

          <EchoGuideButton />
        </div>

        <PlanetHeroVisual />
      </div>

      <p
        className="home-bottom-quote"
        aria-label="你留下的每一次表达，都在让另一个你逐渐成形"
      >
        <span
          className="home-bottom-quote__mark home-bottom-quote__mark--left"
          aria-hidden="true"
        >
          “
        </span>
        <span className="home-bottom-quote__body">
          <span className="home-bottom-quote__line">
            你留下的每一次表达，都在让另一个你逐渐成形
          </span>
          <span className="home-bottom-quote__shine" aria-hidden="true">
            <span>你留下的每一次表达，都在让另一个你逐渐成形</span>
          </span>
        </span>
        <span
          className="home-bottom-quote__mark home-bottom-quote__mark--right"
          aria-hidden="true"
        >
          ”
        </span>
      </p>
    </section>
  );
}

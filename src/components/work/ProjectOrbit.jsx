import { useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowUpRight, Check, Maximize2 } from "lucide-react";
import { FaGithub } from "react-icons/fa6";
import BrowserFrame from "./BrowserFrame";
import StatusBadge from "./StatusBadge";
import StackChips from "./StackChips";
import { useSettings } from "../../context/SettingsContext";
import { useUI } from "../../context/UIContext";
import { localDigits } from "../../lib/digits";
import { scrollToY } from "../../lib/scroll";

const EASE = [0.22, 1, 0.36, 1];
const host = (url) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

// Scroll position in "project units" (0 … n-1), resting on each project for a
// while before turning to the next one.
const dwell = (raw) => {
  const base = Math.floor(raw);
  const t = Math.min(1, Math.max(0, (raw - base - 0.2) / 0.6));
  return base + t * t * (3 - 2 * t);
};

// Angle of slide `index` on the ring when the ring is turned to `position`.
const angleOf = (index, position, total) => {
  let d = (index - position) % total;
  if (d > total / 2) d -= total;
  if (d < -total / 2) d += total;
  return (d / total) * Math.PI * 2;
};

function Slide({ project, index, total, position, active, onSelect }) {
  const { t, tr } = useSettings();
  const angle = useTransform(position, (p) => angleOf(index, p, total));
  const x = useTransform(angle, (a) => `calc(-50% + ${Math.sin(a) * 78}%)`);
  const z = useTransform(angle, (a) => (Math.cos(a) - 1) * 380);
  const rotateY = useTransform(angle, (a) => Math.sin(a) * 42);
  const opacity = useTransform(angle, (a) => 0.12 + 0.88 * ((Math.cos(a) + 1) / 2) ** 2);
  const zIndex = useTransform(angle, (a) => Math.round(Math.cos(a) * 100) + 100);
  // Some covers already draw a phone; a floating one would make two.
  const phone = project.coverHasPhone ? null : project.gallery.find((src) => src.includes("-mobile"));

  return (
    <motion.div className="absolute left-1/2 top-0 w-full" style={{ x, z, rotateY, opacity, zIndex }}>
      <button
        onClick={onSelect}
        tabIndex={active ? 0 : -1}
        className="group relative block w-full text-left"
        aria-label={active ? `${t.work.caseStudy}: ${project.title}` : project.title}
      >
        <BrowserFrame
          url={project.live ? host(project.live) : tr(project.note) ?? project.title}
          className={`!bg-elev transition-[border-color,box-shadow] duration-500 ${active ? "!border-primary/50 !shadow-glow" : ""}`}
        >
          <div className="relative overflow-hidden">
            <img
              src={project.image}
              alt={`${project.title} — screenshot`}
              width="1280"
              height="640"
              className="aspect-[2/1] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
            {/* one light sweep every time a project arrives at the front */}
            {active && (
              <motion.span
                aria-hidden
                initial={{ x: "-130%" }}
                animate={{ x: "330%" }}
                transition={{ duration: 1.1, delay: 0.25, ease: EASE }}
                className="absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent"
              />
            )}
          </div>
        </BrowserFrame>

        <AnimatePresence>
          {active && phone && (
            <motion.span
              initial={{ opacity: 0, y: 70, rotate: 16, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, rotate: 6, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.85, transition: { duration: 0.2 } }}
              transition={{ type: "spring", stiffness: 180, damping: 18, delay: 0.15 }}
              className="absolute -bottom-6 -right-7 block w-[17%] overflow-hidden rounded-[1.1rem] border-[3px] border-[#0d1514] bg-[#0d1514] shadow-2xl"
            >
              <img src={phone} alt="" className="aspect-[9/17] w-full object-cover object-top" />
            </motion.span>
          )}
        </AnimatePresence>
      </button>
    </motion.div>
  );
}

const panel = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
  exit: { opacity: 0, y: -12, transition: { duration: 0.18 } },
};
const line = {
  hidden: { opacity: 0, y: 22, filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.45, ease: EASE } },
};

function Details({ project, index }) {
  const { t, tr, lang } = useSettings();
  const { openProject } = useUI();

  return (
    <motion.article variants={panel} initial="hidden" animate="show" exit="exit" className="grid grid-cols-[1.15fr_1fr] gap-10">
      <div>
        <motion.div variants={line} className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono text-xs text-primary">0{index + 1}</span>
          <span className="eyebrow">
            {tr(project.kicker)} · {localDigits(project.year, lang)}
          </span>
          <StatusBadge status={project.status} />
        </motion.div>
        <motion.h3 variants={line} className="mt-2 font-display text-4xl font-bold tracking-tight">
          {project.title}
        </motion.h3>
        <motion.p variants={line} lang={/[ঀ-৿]/.test(project.tagline) ? "bn" : undefined} className="font-display text-base text-accent">
          {project.tagline}
        </motion.p>
        <motion.p variants={line} className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">
          {tr(project.summary)}
        </motion.p>
        <motion.div variants={line} className="mt-4 flex flex-wrap items-center gap-2.5">
          {project.live && (
            <a href={project.live} target="_blank" rel="noreferrer" className="btn-primary group">
              {t.work.visit}
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          )}
          {project.code && (
            <a href={project.code} target="_blank" rel="noreferrer" className="btn-ghost">
              <FaGithub className="h-4 w-4" />
              {t.work.source}
            </a>
          )}
          <button onClick={() => openProject(project)} className="btn-ghost">
            <Maximize2 className="h-4 w-4" />
            {t.work.caseStudy}
          </button>
        </motion.div>
      </div>

      <div className="pt-1">
        <ul className="space-y-2">
          {project.highlights.slice(0, 3).map((h) => (
            <motion.li variants={line} key={h.en} className="flex gap-3 text-sm leading-snug">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
              <span className="text-fg/85">{tr(h)}</span>
            </motion.li>
          ))}
        </ul>
        <motion.div variants={line}>
          <StackChips items={project.stack} className="mt-4" />
        </motion.div>
      </div>
    </motion.article>
  );
}

// Featured products on a 3D ring: the page stays put while scrolling turns it.
export default function ProjectOrbit({ projects }) {
  const ref = useRef(null);
  const total = projects.length;
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const target = useTransform(scrollYProgress, (p) => dwell(p * (total - 1)));
  const position = useSpring(target, { stiffness: 140, damping: 24, mass: 0.6 });
  useMotionValueEvent(target, "change", (v) => setActive(Math.round(v)));

  // The whole scene leans a little towards the mouse.
  const tiltX = useSpring(useMotionValue(0), { stiffness: 90, damping: 18 });
  const tiltY = useSpring(useMotionValue(0), { stiffness: 90, damping: 18 });
  const onPointerMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    tiltY.set(((e.clientX - r.left) / r.width - 0.5) * 7);
    tiltX.set(((e.clientY - r.top) / r.height - 0.5) * -6);
  };
  const onPointerLeave = () => {
    tiltX.set(0);
    tiltY.set(0);
  };

  const goTo = (i) => {
    const el = ref.current;
    const start = el.getBoundingClientRect().top + window.scrollY;
    scrollToY(start + (i / (total - 1)) * (el.offsetHeight - window.innerHeight));
  };

  const { openProject } = useUI();
  const project = projects[active];

  return (
    <div ref={ref} className="relative mt-6" style={{ height: `${total * 85}svh` }}>
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center pb-3 pt-[5.25rem]">
        <nav aria-label="Projects" className="relative z-10 flex justify-center gap-2">
          {projects.map((p, i) => (
            <button
              key={p.id}
              onClick={() => goTo(i)}
              aria-current={i === active}
              className={`relative rounded-full px-4 py-2 text-sm transition-colors ${i === active ? "text-on-primary" : "text-muted hover:text-fg"}`}
            >
              {i === active && (
                <motion.span layoutId="orbit-pill" className="absolute inset-0 rounded-full bg-primary" transition={{ type: "spring", stiffness: 380, damping: 32 }} />
              )}
              <span className="relative">{p.title}</span>
            </button>
          ))}
        </nav>

        <div className="relative mt-5" onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
          {/* orbit lines on the "floor" */}
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-[68%] h-[46%] w-[88%] -translate-x-1/2 rounded-[50%] border border-primary/20" />
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-[40%] h-[90%] w-[62%] -translate-x-1/2 rounded-[50%]"
            style={{ background: "radial-gradient(closest-side, rgb(var(--primary) / 0.18), transparent)" }}
          />

          <motion.div style={{ rotateX: tiltX, rotateY: tiltY, transformPerspective: 1400 }}>
            <div
              className="relative mx-auto"
              style={{
                width: "min(620px, 46vw, calc((100svh - 490px) * 2))",
                aspectRatio: "620 / 351",
                perspective: "1400px",
              }}
            >
              {projects.map((p, i) => (
                <Slide
                  key={p.id}
                  project={p}
                  index={i}
                  total={total}
                  position={position}
                  active={i === active}
                  onSelect={() => (i === active ? openProject(p) : goTo(i))}
                />
              ))}
            </div>
          </motion.div>
        </div>

        <div className="relative z-10 mx-auto mt-8 min-h-[14.5rem] w-full max-w-5xl">
          <AnimatePresence mode="wait">
            <Details key={project.id} project={project} index={active} />
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import {
  FIGURE_DATA,
  PART_ORDER,
  normalizeFigure,
  parseFigure,
  setDef,
  withPart,
  type PartType,
} from "@/lib/habbo/figure";
import { HabboAvatar } from "./HabboAvatar";

type TabId = "hr" | "ch" | "lg" | "sh" | "fa" | "extra";

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "hr", label: "Cabelo", icon: "head_hair.png" },
  { id: "ch", label: "Camisa", icon: "top_shirt.png" },
  { id: "lg", label: "Calça", icon: "bottom_trousers.png" },
  { id: "sh", label: "Sapatos", icon: "bottom_shoes.png" },
  { id: "fa", label: "Rosto", icon: "head_face_accessories.png" },
  { id: "extra", label: "Extras", icon: "head_accessories.png" },
];

const EXTRA_GROUPS: { type: PartType; label: string }[] = [
  { type: "ha", label: "Chapéus" },
  { type: "he", label: "Óculos" },
  { type: "ca", label: "Acessórios" },
];

const TITLES: Record<TabId, string> = {
  hr: "Cabelo",
  ch: "Camisa",
  lg: "Calça",
  sh: "Sapatos",
  fa: "Rosto",
  extra: "Extras",
};

const HEAD_TABS: TabId[] = ["hr", "fa", "extra"];

const SPEC_LABELS: Record<PartType, string> = {
  hd: "Corpo",
  hr: "Cabelo",
  ha: "Chapéu",
  he: "Óculos",
  fa: "Rosto",
  ch: "Camisa",
  lg: "Calça",
  sh: "Sapatos",
  ca: "Acessório",
};

const DIRECTIONS: { value: number; label: string }[] = [
  { value: 0, label: "De costas" },
  { value: 2, label: "De lado" },
  { value: 4, label: "De frente" },
  { value: 6, label: "De lado" },
];

type Look = { id: string; name: string; figure: string };

/** Combinações fechadas com as peças que já existem no catálogo do lago. */
const LOOKS: Look[] = [
  {
    id: "pescador",
    name: "Pescador raiz",
    figure: "hd-180-2.hr-800-2.ha-120-7.fa-1201-1.ch-255-10.lg-280-3.sh-310-2",
  },
  {
    id: "cais",
    name: "Cais noturno",
    figure: "hd-180-4.hr-810-1.fa-1205-1.ch-265-11.lg-280-1.sh-305-1.he-120-1",
  },
  {
    id: "capita",
    name: "Capitã do lago",
    figure: "hd-185-2.hr-850-4.fa-1201-1.ch-275-1.lg-290-1.sh-315-4.ca-200-1",
  },
  {
    id: "gelo",
    name: "Gelo fino",
    figure: "hd-185-1.hr-880-10.ha-110-3.fa-1202-1.ch-260-6.lg-280-5.sh-310-5",
  },
  {
    id: "sol",
    name: "Domingo de sol",
    figure: "hd-180-3.hr-860-3.fa-1203-1.ch-280-4.lg-285-7.sh-320-7.he-130-3",
  },
  {
    id: "urbano",
    name: "Descida urbana",
    figure: "hd-180-5.hr-870-8.fa-1204-1.ch-265-12.lg-295-4.sh-305-3.ca-220-3",
  },
];

function directionLabel(direction: number): string {
  return DIRECTIONS.find((item) => item.value === direction)?.label ?? "De frente";
}

export default function Wardrobe({
  figure,
  onClose,
  onSaved,
}: {
  figure: string;
  onClose: () => void;
  onSaved: (figure: string) => void;
}) {
  const saved = useMemo(() => normalizeFigure(figure), [figure]);
  const [draft, setDraft] = useState(saved);
  const [tab, setTab] = useState<TabId>("hr");
  const [direction, setDirection] = useState(4);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parts = useMemo(() => parseFigure(draft), [draft]);
  const gender = parts.hd?.setId === FIGURE_DATA.gender.female.hd ? "female" : "male";
  const dirty = draft !== saved;

  const apply = (type: PartType, patch: { setId?: number; colorId?: number }) => {
    setDraft((current) => withPart(current, type, patch));
  };

  const setGender = (next: "male" | "female") => {
    apply("hd", { setId: FIGURE_DATA.gender[next].hd });
  };

  const equip = async () => {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/avatar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ figure: draft }),
      });
      const data = (await response.json().catch(() => ({}))) as { figure?: string; error?: string };
      if (!response.ok || !data.figure) {
        setError(data.error ?? "Não deu para equipar a skin.");
        return;
      }
      onSaved(data.figure);
    } catch {
      setError("Sem conexão para equipar a skin.");
    } finally {
      setSaving(false);
    }
  };

  const colorTargets: PartType[] = tab === "extra" ? ["ca"] : [tab as PartType];
  const headTab = HEAD_TABS.includes(tab);

  const optionFigure = (type: PartType, setId: number) => withPart(draft, type, { setId });

  const renderOption = (type: PartType, setId: number, label: string) => {
    const active = parts[type]?.setId === setId;
    const headOnly = type === "hr" || type === "ha" || type === "he" || type === "fa";
    return (
      <button
        key={`${type}-${setId}`}
        type="button"
        className={active ? "hb-option is-on" : "hb-option"}
        onClick={() => apply(type, { setId })}
        aria-pressed={active}
        aria-label={`${SPEC_LABELS[type]}: ${label}`}
      >
        <span className="hb-option-art" aria-hidden>
          <HabboAvatar figure={optionFigure(type, setId)} headOnly={headOnly} />
        </span>
        <span className="hb-option-text">{label}</span>
      </button>
    );
  };

  return (
    <div className="hb-backdrop" onClick={onClose} role="presentation">
      <div
        className="hb-modal hb-wardrobe"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hb-wardrobe-title"
        aria-busy={saving || undefined}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="hb-modal-head hb-arena-head">
          <div className="hb-arena-heading">
            <span className="hb-arena-eyebrow">Seleção de skin</span>
            <h2 id="hb-wardrobe-title">Sua próxima pescaria começa aqui</h2>
          </div>
          <button type="button" className="hb-close" onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </header>

        <div className="hb-wardrobe-body">
          <aside className="hb-arena" aria-label="Prévia da skin">
            <div className="hb-arena-stage">
              <span className="hb-arena-beam" aria-hidden />
              <span className="hb-arena-ring" aria-hidden />
              <HabboAvatar
                className="hb-arena-avatar"
                figure={draft}
                direction={direction}
                action="std"
                frame={0}
              />
              <span className="hb-arena-pedestal" aria-hidden />
              <span className="hb-arena-plate">
                {gender === "female" ? "Feminino" : "Masculino"} · {directionLabel(direction)}
              </span>
            </div>

            <div className="hb-arena-tools">
              <button
                type="button"
                className="hb-round"
                onClick={() => setDirection((value) => (value + 7) % 8)}
                aria-label="Girar a skin para a esquerda"
              >
                ◀
              </button>
              <span className="hb-arena-view">{directionLabel(direction)}</span>
              <button
                type="button"
                className="hb-round"
                onClick={() => setDirection((value) => (value + 1) % 8)}
                aria-label="Girar a skin para a direita"
              >
                ▶
              </button>
            </div>

            <div className="hb-gender" role="group" aria-label="Corpo">
              <button
                type="button"
                className={gender === "male" ? "hb-gender-btn is-on" : "hb-gender-btn"}
                onClick={() => setGender("male")}
                aria-pressed={gender === "male"}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/bobba/ui/avatar_editor/gender_male.png" alt="" />
                Masculino
              </button>
              <button
                type="button"
                className={gender === "female" ? "hb-gender-btn is-on" : "hb-gender-btn"}
                onClick={() => setGender("female")}
                aria-pressed={gender === "female"}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/bobba/ui/avatar_editor/gender_female.png" alt="" />
                Feminino
              </button>
            </div>

            <div className="hb-arena-cta">
              <button
                type="button"
                className="hb-btn hb-btn-primary hb-equip"
                onClick={equip}
                disabled={saving}
              >
                {saving ? "Equipando…" : "Equipar skin"}
              </button>
              <button
                type="button"
                className="hb-btn hb-btn-ghost"
                onClick={() => {
                  setDraft(saved);
                  setError(null);
                }}
                disabled={!dirty || saving}
              >
                Descartar
              </button>
            </div>

            <dl className="hb-spec">
              {PART_ORDER.map((type) => {
                const part = parts[type];
                const def = part ? setDef(type, part.setId) : undefined;
                const empty = !def || def.id === 0;
                return (
                  <div className="hb-spec-row" key={type}>
                    <dt>{SPEC_LABELS[type]}</dt>
                    <dd className={empty ? "is-empty" : undefined}>{empty ? "—" : def.label}</dd>
                  </div>
                );
              })}
            </dl>
          </aside>

          <section className="hb-wardrobe-panel" aria-label="Catálogo de peças">
            <div className="hb-looks">
              <div className="hb-looks-head">
                <h3 className="hb-panel-title">Looks prontos</h3>
                <span className="hb-looks-hint">Toque para vestir</span>
              </div>
              <div className="hb-look-row">
                {LOOKS.map((look) => {
                  const active = normalizeFigure(look.figure) === draft;
                  return (
                    <button
                      key={look.id}
                      type="button"
                      className={active ? "hb-look is-on" : "hb-look"}
                      onClick={() => setDraft(normalizeFigure(look.figure))}
                      aria-pressed={active}
                    >
                      <HabboAvatar figure={look.figure} />
                      <span>{look.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <nav className="hb-tabs" aria-label="Categorias">
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={tab === item.id ? "hb-tab is-on" : "hb-tab"}
                  onClick={() => setTab(item.id)}
                  aria-pressed={tab === item.id}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/bobba/ui/avatar_editor/${item.icon}`} alt="" />
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>

            <div className="hb-option-head">
              <h3 className="hb-panel-title">{TITLES[tab]}</h3>
              <span className="hb-option-count">
                {tab === "extra"
                  ? `${EXTRA_GROUPS.reduce((total, group) => total + FIGURE_DATA.sets[group.type].length, 0)} peças`
                  : `${FIGURE_DATA.sets[tab as PartType].length} opções`}
              </span>
            </div>

            <div className="hb-options">
              {tab === "extra" ? (
                EXTRA_GROUPS.map((group) => (
                  <div key={group.type} className="hb-option-group">
                    <span className="hb-option-label">{group.label}</span>
                    <div className="hb-option-grid">
                      {FIGURE_DATA.sets[group.type].map((set) =>
                        renderOption(group.type, set.id, set.label),
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className={headTab ? "hb-option-grid is-head" : "hb-option-grid"}>
                  {FIGURE_DATA.sets[tab as PartType].map((set) =>
                    renderOption(tab as PartType, set.id, set.label),
                  )}
                </div>
              )}
            </div>

            <div className="hb-colors">
              {colorTargets.map((target) =>
                target === "fa" ? null : (
                  <div key={target} className="hb-color-row">
                    <span className="hb-option-label">
                      {target === "ca" ? "Cor do acessório" : "Cor"}
                    </span>
                    <div className="hb-swatches">
                      {(FIGURE_DATA.palettes[target] ?? []).map((color, index) => {
                        const active = parts[target]?.colorId === index + 1;
                        return (
                          <button
                            key={`${target}-${index}`}
                            type="button"
                            className={active ? "hb-swatch is-on" : "hb-swatch"}
                            style={{ background: color }}
                            onClick={() => apply(target, { colorId: index + 1 })}
                            aria-label={`${SPEC_LABELS[target]}, cor ${index + 1}`}
                            aria-pressed={active}
                          />
                        );
                      })}
                    </div>
                  </div>
                ),
              )}

              <div className="hb-color-row">
                <span className="hb-option-label">Pele</span>
                <div className="hb-swatches">
                  {Object.entries(FIGURE_DATA.skinTones).map(([key, tone]) => (
                    <button
                      key={`tone-${key}`}
                      type="button"
                      className={parts.hd?.colorId === Number(key) ? "hb-swatch is-on" : "hb-swatch"}
                      style={{ background: tone }}
                      onClick={() => apply("hd", { colorId: Number(key) })}
                      aria-label={`Tom de pele ${key}`}
                      aria-pressed={parts.hd?.colorId === Number(key)}
                    />
                  ))}
                </div>
              </div>
            </div>

            <details className="hb-figure-string">
              <summary>Código da skin</summary>
              <code>{draft}</code>
            </details>
          </section>
        </div>

        <footer className="hb-modal-foot hb-arena-foot">
          {error ? (
            <span className="hb-error" role="alert">
              {error}
            </span>
          ) : (
            <span className="hb-muted">A skin só muda no lago depois de equipar.</span>
          )}
          <div className="hb-foot-actions">
            <button type="button" className="hb-btn" onClick={onClose}>
              Cancelar
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

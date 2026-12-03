"use client";

import { useMemo, useState } from "react";
import { FIGURE_DATA, normalizeFigure, parseFigure, withPart, type PartType } from "@/lib/habbo/figure";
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

export default function Wardrobe({
  figure,
  onClose,
  onSaved,
}: {
  figure: string;
  onClose: () => void;
  onSaved: (figure: string) => void;
}) {
  const [draft, setDraft] = useState(() => normalizeFigure(figure));
  const [tab, setTab] = useState<TabId>("hr");
  const [direction, setDirection] = useState(4);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parts = useMemo(() => parseFigure(draft), [draft]);
  const gender = parts.hd?.setId === FIGURE_DATA.gender.female.hd ? "female" : "male";

  const apply = (type: PartType, patch: { setId?: number; colorId?: number }) => {
    setDraft((current) => withPart(current, type, patch));
  };

  const setGender = (next: "male" | "female") => {
    apply("hd", { setId: FIGURE_DATA.gender[next].hd });
  };

  const save = async () => {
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
        setError(data.error ?? "Não deu para salvar o visual.");
        return;
      }
      onSaved(data.figure);
    } catch {
      setError("Sem conexão para salvar o visual.");
    } finally {
      setSaving(false);
    }
  };

  const colorTargets: PartType[] = tab === "extra" ? ["ca"] : [tab as PartType];

  return (
    <div className="hb-backdrop" onClick={onClose} role="presentation">
      <div
        className="hb-modal hb-wardrobe"
        role="dialog"
        aria-modal="true"
        aria-label="Editor de visual"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="hb-modal-head">
          <h2>Meu visual</h2>
          <button type="button" className="hb-close" onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </header>

        <div className="hb-wardrobe-body">
          <div className="hb-preview">
            <div className="hb-preview-stage">
              <HabboAvatar figure={draft} direction={direction} action="std" frame={0} />
            </div>
            <div className="hb-preview-tools">
              <button
                type="button"
                className="hb-round"
                onClick={() => setDirection((value) => (value + 7) % 8)}
                aria-label="Girar para a esquerda"
              >
                ◀
              </button>
              <span>direção {direction}</span>
              <button
                type="button"
                className="hb-round"
                onClick={() => setDirection((value) => (value + 1) % 8)}
                aria-label="Girar para a direita"
              >
                ▶
              </button>
            </div>
            <div className="hb-gender">
              <button
                type="button"
                className={gender === "male" ? "hb-gender-btn is-on" : "hb-gender-btn"}
                onClick={() => setGender("male")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/bobba/ui/avatar_editor/gender_male.png" alt="" />
                Masculino
              </button>
              <button
                type="button"
                className={gender === "female" ? "hb-gender-btn is-on" : "hb-gender-btn"}
                onClick={() => setGender("female")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/bobba/ui/avatar_editor/gender_female.png" alt="" />
                Feminino
              </button>
            </div>
          </div>

          <div className="hb-wardrobe-panel">
            <nav className="hb-tabs" aria-label="Categorias">
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={tab === item.id ? "hb-tab is-on" : "hb-tab"}
                  onClick={() => setTab(item.id)}
                  title={item.label}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/bobba/ui/avatar_editor/${item.icon}`} alt="" />
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>

            <h3 className="hb-panel-title">{TITLES[tab]}</h3>

            <div className="hb-options">
              {tab === "extra"
                ? EXTRA_GROUPS.map((group) => (
                    <div key={group.type} className="hb-option-group">
                      <span className="hb-option-label">{group.label}</span>
                      <div className="hb-option-grid">
                        {FIGURE_DATA.sets[group.type].map((set) => (
                          <button
                            key={set.id}
                            type="button"
                            className={parts[group.type]?.setId === set.id ? "hb-option is-on" : "hb-option"}
                            onClick={() => apply(group.type, { setId: set.id })}
                          >
                            {set.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                : (
                    <div className="hb-option-grid">
                      {FIGURE_DATA.sets[tab as PartType].map((set) => (
                        <button
                          key={set.id}
                          type="button"
                          className={parts[tab as PartType]?.setId === set.id ? "hb-option is-on" : "hb-option"}
                          onClick={() => apply(tab as PartType, { setId: set.id })}
                        >
                          {set.label}
                        </button>
                      ))}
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
                      {(FIGURE_DATA.palettes[target] ?? []).map((color, index) => (
                        <button
                          key={`${target}-${index}`}
                          type="button"
                          className={parts[target]?.colorId === index + 1 ? "hb-swatch is-on" : "hb-swatch"}
                          style={{ background: color }}
                          onClick={() => apply(target, { colorId: index + 1 })}
                          aria-label={`Cor ${index + 1}`}
                        />
                      ))}
                    </div>
                  </div>
                ),
              )}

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
                  />
                ))}
              </div>
            </div>

            <p className="hb-figure-string">
              <span>figure</span>
              <code>{draft}</code>
            </p>
          </div>
        </div>

        <footer className="hb-modal-foot">
          {error ? <span className="hb-error">{error}</span> : <span className="hb-muted">Salvo no seu cadastro do lago.</span>}
          <div className="hb-foot-actions">
            <button type="button" className="hb-btn" onClick={onClose}>
              Cancelar
            </button>
            <button type="button" className="hb-btn hb-btn-primary" onClick={save} disabled={saving}>
              {saving ? "Salvando…" : "Salvar visual"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}



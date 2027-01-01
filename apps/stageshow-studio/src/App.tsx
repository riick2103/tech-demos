import { useEffect, useMemo, useState } from 'react'
import { Download, Pause, Play, RotateCcw, Video } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { SPEEDS, type LookName, type SceneId, type Speed } from '@/scene/bridge'
import { SCENES, isSceneId } from '@/scenes/registry'
import { DEFAULT_PREFS, PREFS_KEY, parsePrefs, serializePrefs, type Prefs } from '@/studio/prefs'
import { formatTime } from '@/studio/transport'
import { useScene } from '@/studio/use-scene'
import './studio/studio.css'

const LOOKS: { id: LookName; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'blueprint', label: 'Blueprint' },
  { id: 'glass', label: 'Glass' },
]

const SWATCHES = ['#5B67F1', '#0F766E', '#C2410C', '#BE185D', '#1D4ED8', '#111827']

function loadPrefs(): Prefs {
  try {
    return parsePrefs(localStorage.getItem(PREFS_KEY))
  } catch {
    return DEFAULT_PREFS
  }
}

export default function App() {
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs)
  const scene = SCENES.find((item) => item.id === prefs.scene) ?? SCENES[0]!
  const studio = useScene(prefs.scene, prefs.branding, prefs.speed)

  useEffect(() => {
    localStorage.setItem(PREFS_KEY, serializePrefs(prefs))
  }, [prefs])

  const setBranding = (patch: Partial<Prefs['branding']>) => {
    setPrefs((prev) => ({ ...prev, branding: { ...prev.branding, ...patch } }))
  }

  const duration = studio.transport.duration
  const elapsed = studio.transport.elapsed
  const sliderMax = duration ?? Math.max(elapsed, 1)
  const exporting = studio.exportState.kind === 'shot' || studio.exportState.kind === 'record'
  const progressLabel = useMemo(() => {
    if (studio.exportState.kind === 'shot') return 'Saving still…'
    if (studio.exportState.kind === 'record') {
      const pct = Math.round(studio.exportState.progress * 100)
      return studio.exportState.phase === 'capture' ? `Capturing ${pct}%` : `Encoding ${pct}%`
    }
    if (studio.exportState.kind === 'error') return studio.exportState.message
    return null
  }, [studio.exportState])

  return (
    <div className="studio">
      <header className="studio-top">
        <div className="studio-brand">
          <span className="studio-mark" aria-hidden>
            {(prefs.branding.product[0] ?? 'R').toUpperCase()}
          </span>
          <div>
            <p className="studio-name">Stageshow Studio</p>
            <p className="studio-sub">{prefs.branding.product}</p>
          </div>
        </div>
        <Tabs
          value={prefs.scene}
          onValueChange={(value) => {
            if (isSceneId(value)) setPrefs((prev) => ({ ...prev, scene: value as SceneId }))
          }}
        >
          <TabsList>
            {SCENES.map((item) => (
              <TabsTrigger key={item.id} value={item.id}>
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </header>

      <div className="studio-body">
        <main className="studio-stage">
          <div className="studio-stage-meta">
            <h1>{scene.label}</h1>
            <p>{scene.blurb}</p>
          </div>
          <div className="studio-frame" style={{ aspectRatio: `${scene.width} / ${scene.height}` }}>
            <iframe
              key={prefs.scene}
              ref={studio.frame}
              title={`${scene.label} scene`}
              src={studio.src}
              onLoad={studio.onLoad}
            />
          </div>
          {(studio.transport.error || progressLabel) && (
            <p className="studio-banner" data-error={studio.transport.error || studio.exportState.kind === 'error' || undefined}>
              {studio.transport.error ?? progressLabel}
            </p>
          )}
        </main>

        <aside className="studio-side">
          <section>
            <h2>Brand</h2>
            <div className="studio-field">
              <Label htmlFor="product">Product name</Label>
              <Input
                id="product"
                value={prefs.branding.product}
                maxLength={24}
                onChange={(event) => setBranding({ product: event.target.value })}
              />
            </div>
            <div className="studio-field">
              <Label htmlFor="headline">Headline</Label>
              <Input
                id="headline"
                value={prefs.branding.headline}
                maxLength={80}
                onChange={(event) => setBranding({ headline: event.target.value })}
              />
            </div>
            <div className="studio-field">
              <Label htmlFor="accent">Accent</Label>
              <div className="studio-accent">
                <input
                  id="accent"
                  type="color"
                  value={prefs.branding.accent.length === 4 ? expandHex(prefs.branding.accent) : prefs.branding.accent}
                  onChange={(event) => setBranding({ accent: event.target.value.toUpperCase() })}
                />
                <Input
                  value={prefs.branding.accent}
                  maxLength={7}
                  onChange={(event) => setBranding({ accent: event.target.value })}
                />
              </div>
              <div className="studio-swatches">
                {SWATCHES.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className="studio-swatch"
                    data-on={prefs.branding.accent.toUpperCase() === color || undefined}
                    style={{ background: color }}
                    aria-label={`Accent ${color}`}
                    onClick={() => setBranding({ accent: color })}
                  />
                ))}
              </div>
            </div>
          </section>

          <section>
            <h2>Look</h2>
            <ToggleGroup
              type="single"
              variant="outline"
              value={prefs.branding.theme}
              onValueChange={(value) => {
                if (value) setBranding({ theme: value as LookName })
              }}
              className="studio-looks"
            >
              {LOOKS.map((look) => (
                <ToggleGroupItem key={look.id} value={look.id}>
                  {look.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </section>

          <section>
            <h2>Export</h2>
            <div className="studio-export">
              <Button variant="outline" disabled={!studio.transport.ready || exporting} onClick={studio.shoot}>
                <Download />
                PNG still
              </Button>
              <Button disabled={!studio.transport.ready || exporting} onClick={studio.record}>
                <Video />
                Record loop
              </Button>
            </div>
            <p className="studio-hint">Stills save as PNG. The loop records in the browser as WebM.</p>
          </section>
        </aside>
      </div>

      <footer className="studio-transport">
        <div className="studio-transport-btns">
          <Button
            size="icon"
            variant="outline"
            aria-label={studio.transport.playing ? 'Pause' : 'Play'}
            disabled={!studio.transport.ready || studio.transport.busy}
            onClick={() => (studio.transport.playing ? studio.pause() : studio.play())}
          >
            {studio.transport.playing ? <Pause /> : <Play />}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Replay"
            disabled={!studio.transport.ready || studio.transport.busy}
            onClick={studio.replay}
          >
            <RotateCcw />
          </Button>
        </div>
        <span className="studio-time">{formatTime(elapsed)}</span>
        <Slider
          min={0}
          max={sliderMax}
          step={50}
          value={[Math.min(elapsed, sliderMax)]}
          disabled={!studio.transport.ready || duration === null || studio.transport.busy}
          onValueChange={(value) => studio.scrub(value[0] ?? 0)}
          onValueCommit={(value) => studio.seek(value[0] ?? 0)}
          className="studio-scrub"
        />
        <span className="studio-time studio-time--end">{duration === null ? '–:––.–' : formatTime(duration)}</span>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={String(prefs.speed)}
          onValueChange={(value) => {
            const next = Number(value) as Speed
            if (!SPEEDS.includes(next)) return
            setPrefs((prev) => ({ ...prev, speed: next }))
            studio.setSpeed(next)
          }}
        >
          {SPEEDS.map((item) => (
            <ToggleGroupItem key={item} value={String(item)}>
              {item}×
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </footer>
    </div>
  )
}

function expandHex(color: string): string {
  const h = color.slice(1)
  return `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`
}

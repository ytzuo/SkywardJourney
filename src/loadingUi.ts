export type LoadingUI = {
  show: (badge: string, title: string, stage: string, progress: number) => void
  step: (stage: string, progress: number) => void
  hide: () => void
  yieldPaint: () => Promise<void>
}

export function createLoadingUI(): LoadingUI {
  const overlay = document.getElementById('loadingOverlay')!
  const badgeEl = document.getElementById('loadingBadge')!
  const titleEl = document.getElementById('loadingTitle')!
  const stageEl = document.getElementById('loadingStage')!
  const fillEl = document.getElementById('loadingFill')!

  const setProgress = (p: number) => {
    const pct = Math.max(0, Math.min(100, Math.round(p)))
    fillEl.style.width = `${pct}%`
  }

  return {
    show(badge, title, stage, progress) {
      badgeEl.textContent = badge
      titleEl.textContent = title
      stageEl.textContent = stage
      setProgress(progress)
      overlay.classList.remove('done')
    },
    step(stage, progress) {
      stageEl.textContent = stage
      setProgress(progress)
    },
    hide() {
      setProgress(100)
      overlay.classList.add('done')
    },
    yieldPaint() {
      return new Promise<void>((resolve) => {
        requestAnimationFrame(() => setTimeout(resolve, 0))
      })
    },
  }
}

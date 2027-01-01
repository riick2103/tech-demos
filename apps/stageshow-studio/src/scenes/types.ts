import type { ComponentType } from 'react'
import type { SceneBranding } from '@/scene/bridge'

/** Every scene is a React component that takes the editable branding. */
export type SceneProps = { branding: SceneBranding }

export interface SceneMeta {
  id: string
  label: string
  /** One line shown under the scene switcher. */
  blurb: string
  /** Design size, used to size the iframe's aspect ratio in the studio. */
  width: number
  height: number
  Component: ComponentType<SceneProps>
}

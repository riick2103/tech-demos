import type { SceneId } from '@/scene/bridge'
import type { SceneMeta } from './types'
import AssignScene from './assign'
import DesignScene from './design'
import SwipeScene from './swipe'
import BentoScene from './bento'

export const SCENES: SceneMeta[] = [
  {
    id: 'assign',
    label: 'Assign',
    blurb: 'Hand a task to a teammate from the command menu.',
    width: 920,
    height: 470,
    Component: AssignScene,
  },
  {
    id: 'design',
    label: 'Design',
    blurb: 'Select a button, open its fill, and drag the hue.',
    width: 860,
    height: 480,
    Component: DesignScene,
  },
  {
    id: 'swipe',
    label: 'Swipe',
    blurb: 'Archive a message with one swipe on the phone.',
    width: 400,
    height: 480,
    Component: SwipeScene,
  },
  {
    id: 'bento',
    label: 'Bento',
    blurb: 'The three stories, composed as one features grid.',
    width: 1040,
    height: 680,
    Component: BentoScene,
  },
]

export function sceneById(id: string): SceneMeta | undefined {
  return SCENES.find((scene) => scene.id === id)
}

export function isSceneId(id: string): id is SceneId {
  return SCENES.some((scene) => scene.id === id)
}

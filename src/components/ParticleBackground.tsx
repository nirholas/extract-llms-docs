'use client'

import type { ISourceOptions } from '@tsparticles/engine'
import Particles, { ParticlesProvider } from '@tsparticles/react'
import { loadSlim } from '@tsparticles/slim'

const options: ISourceOptions = {
  background: {
    color: {
      value: 'transparent',
    },
  },
  fpsLimit: 60,
  interactivity: {
    events: {
      onClick: {
        enable: true,
        mode: 'push',
      },
      onHover: {
        enable: true,
        mode: 'repulse',
      },
    },
    modes: {
      push: {
        quantity: 2,
      },
      repulse: {
        distance: 120,
        duration: 0.4,
      },
    },
  },
  particles: {
    paint: {
      color: {
        value: ['#ffffff', '#a3a3a3', '#737373'],
      },
      fill: {
        enable: true,
      },
    },
    links: {
      color: '#ffffff',
      distance: 150,
      enable: true,
      opacity: 0.05,
      width: 1,
    },
    move: {
      direction: 'none',
      enable: true,
      outModes: {
        default: 'bounce',
      },
      random: true,
      speed: 0.5,
      straight: false,
    },
    number: {
      density: {
        enable: true,
      },
      value: 40,
    },
    opacity: {
      value: { min: 0.05, max: 0.2 },
      animation: {
        enable: true,
        speed: 0.5,
      },
    },
    shape: {
      type: 'circle',
    },
    size: {
      value: { min: 1, max: 2 },
    },
  },
  detectRetina: true,
}

export default function ParticleBackground() {
  return (
    <ParticlesProvider init={loadSlim}>
      <Particles id="tsparticles" className="fixed inset-0 pointer-events-none" options={options} />
    </ParticlesProvider>
  )
}

import React, { useEffect, useRef } from "react"
import * as THREE from "three"

export default function AnimatedBackground() {
  const mountRef = useRef(null)

  useEffect(() => {
    const mount = mountRef.current
    const scene = new THREE.Scene()

    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100)
    camera.position.z = 18

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(window.innerWidth, window.innerHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    mount.appendChild(renderer.domElement)

    const colors = [0x8b5cf6, 0xec4899, 0x22d3ee]
    const meshes = []
    const geometries = [
      new THREE.IcosahedronGeometry(1.6, 0),
      new THREE.TorusGeometry(1.2, 0.35, 8, 24),
      new THREE.OctahedronGeometry(1.4, 0)
    ]

    for (let i = 0; i < 14; i++) {
      const geometry = geometries[i % geometries.length]
      const material = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        wireframe: true,
        transparent: true,
        opacity: 0.35
      })
      const mesh = new THREE.Mesh(geometry, material)
      mesh.position.set(
        (Math.random() - 0.5) * 30,
        (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 20 - 5
      )
      mesh.userData.spin = { x: (Math.random() - 0.5) * 0.01, y: (Math.random() - 0.5) * 0.01 }
      mesh.userData.floatOffset = Math.random() * Math.PI * 2
      scene.add(mesh)
      meshes.push(mesh)
    }

    let frameId
    const clock = new THREE.Clock()

    const animate = () => {
      const t = clock.getElapsedTime()
      meshes.forEach((mesh) => {
        mesh.rotation.x += mesh.userData.spin.x
        mesh.rotation.y += mesh.userData.spin.y
        mesh.position.y += Math.sin(t + mesh.userData.floatOffset) * 0.002
      })
      renderer.render(scene, camera)
      frameId = requestAnimationFrame(animate)
    }
    animate()

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
      renderer.setSize(window.innerWidth, window.innerHeight)
    }
    window.addEventListener("resize", handleResize)

    return () => {
      cancelAnimationFrame(frameId)
      window.removeEventListener("resize", handleResize)
      geometries.forEach((g) => g.dispose())
      meshes.forEach((m) => m.material.dispose())
      renderer.dispose()
      mount.removeChild(renderer.domElement)
    }
  }, [])

  return (
    <div
      ref={mountRef}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        background: "radial-gradient(ellipse at top, #1a1440 0%, #08070f 70%)"
      }}
    />
  )
}

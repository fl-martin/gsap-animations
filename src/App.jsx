import React, { useRef, useEffect, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Environment, Sky, useCursor } from "@react-three/drei";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import envHDR from "./assets/potsdamer_platz_1k.hdr";

gsap.registerPlugin(ScrollTrigger);

function CameraAnimator() {
	const { camera } = useThree();

	useEffect(() => {
		const titles = gsap.utils.toArray(".section-content");

		const tl = gsap.timeline({
			scrollTrigger: {
				trigger: "#scroll-container",
				start: "top top",
				end: "bottom top",
				scrub: 0.1,
				snap: {
					snapTo: [0, 1 / 3, 2 / 3, 1],
					duration: { min: 0.2, max: 0.5 },
					ease: "power2.out",
					directional: false,
					delay: 0,
				},
			},
		});

		// Proxy object para usar con lookAt
		const lookTarget = { x: 0, y: 0, z: 0 };

		// Cámara se mueve de caja del medio → derecha → izquierda
		tl.to(camera.position, { x: 4, y: 0.2, z: 3, duration: 1 }, 0); // segunda caja (derecha)
		tl.to(camera.position, { x: -3, y: 1.3, z: 6, duration: 1 }, 1); // tercera caja (izquierda)

		tl.to(lookTarget, { x: 2, y: 0.5, z: 0, duration: 1 }, 0); // mirar segunda caja
		tl.to(lookTarget, { x: -2, y: 0.5, z: 0, duration: 1 }, 1); // mirar tercera caja

		// En cada frame, aplicamos lookAt al target animado
		const updateLookAt = () =>
			camera.lookAt(lookTarget.x, lookTarget.y, lookTarget.z);
		gsap.ticker.add(updateLookAt);

		titles.forEach((content, i) => {
			tl.fromTo(
				content,
				{ opacity: 1, x: 0 },
				{ opacity: 0, x: -150, duration: 0.6 },
				i + 0.2
			);
		});

		return () => {
			tl.kill();
			gsap.ticker.remove(updateLookAt);
			ScrollTrigger.getAll().forEach((t) => t.kill());
		};
	}, [camera]);

	return null;
}

function AnimatedBoxes() {
	const boxes = useRef([]);
	const [hovered, setHovered] = useState(null);
	const scaleLoops = useRef([]);
	const pointerOutTweens = useRef([]);

	useCursor(hovered !== null);

	useEffect(() => {
		const tl = gsap.timeline({
			defaults: { duration: 0.6, ease: "power2.out" },
		});

		// START ANIMATION
		boxes.current.forEach((mesh, i) => {
			tl.to(mesh.position, { x: i * 2 - 2 }, i * 0.2)
				.to(mesh.scale, { x: 1, y: 1, z: 1 }, `-=${0.4}`)
				.to(mesh.material, { opacity: 1, duration: 0.6 }, `-=${0.4}`);
		});

		// LOOP ANIMATION
		tl.call(() => {
			boxes.current.forEach((mesh, i) => {
				gsap.to(mesh.position, {
					y: "+=0.5",
					duration: 1.5 + Math.random() * 0.5,
					yoyo: true,
					repeat: -1,
					ease: "sine.inOut",
				});
				const tweenScale = gsap.to(mesh.scale, {
					x: 1.1,
					y: 1.1,
					z: 1.1,
					duration: 1 + Math.random() * 0.5,
					yoyo: true,
					repeat: -1,
					ease: "sine.inOut",
				});

				scaleLoops.current[i] = tweenScale;
			});
		});

		return () => {
			tl.kill();
			gsap.globalTimeline.clear();
		};
	}, []);

	// HOVER ANIMATION
	const handlePointerOver = (i) => {
		setHovered(i);

		scaleLoops.current[i]?.kill();
		pointerOutTweens.current[i]?.kill();

		gsap.to(boxes.current[i].scale, {
			x: 1.5,
			y: 1.5,
			z: 1.5,
			duration: 0.3,
			ease: "power2.inOut",
		});
		gsap.to(boxes.current[i].material.color, {
			r: 1.5,
			g: 0.5,
			b: 0,
			duration: 0.3,
		});
	};
	const handlePointerOut = (i) => {
		setHovered(null);

		pointerOutTweens.current[i] = gsap.to(boxes.current[i].scale, {
			x: 1,
			y: 1,
			z: 1,
			duration: 0.3,
			ease: "power2.inOut",
			onComplete: () => {
				// Solo reiniciamos el loop si sigue fuera del hover
				if (hovered !== i) {
					scaleLoops.current[i] = gsap.to(boxes.current[i].scale, {
						x: 1.1,
						y: 1.1,
						z: 1.1,
						duration: 1 + Math.random() * 0.5,
						yoyo: true,
						repeat: -1,
						ease: "sine.inOut",
					});
				}
			},
		});

		gsap.to(boxes.current[i].material.color, {
			r: 0.2,
			g: 0.8,
			b: 1,
			duration: 0.3,
		});
	};

	const handleClick = (i) => {
		gsap.to(boxes.current[i].rotation, {
			y: boxes.current[i].rotation.y + Math.PI * 3, // 1.5 vueltas (3 * π radianes)
			duration: 1.2,
			ease: "power2.inOut",
		});
	};

	return (
		<group>
			{[0, 1, 2].map((_, i) => (
				<mesh
					key={i}
					ref={(el) => (boxes.current[i] = el)}
					// INITIAL STATE
					position={[-5, 0.5, 0]}
					scale={[0, 0, 0]}
					onPointerOver={() => handlePointerOver(i)}
					onPointerOut={() => handlePointerOut(i)}
					onClick={() => handleClick(i)}
					castShadow
				>
					<boxGeometry args={[1, 1, 1]} />
					<meshStandardMaterial
						color={[0.2, 0.8, 1]}
						roughness={0}
						metalness={0.5}
						transparent
						opacity={0}
					/>
				</mesh>
			))}
		</group>
	);
}

function ScrollSection({ tag, title, index }) {
	return (
		<section className="scroll-section">
			<div className="section-content" data-index={index}>
				<span className="section-tag">{tag}</span>
				<p className="section-text">{title}</p>
			</div>
		</section>
	);
}

export default function App() {
	const sections = [
		{
			tag: "🎬 Entrance + Loop",
			title: "Animated box layout with GSAP entrance and loop animations. Scroll down to explore interactive behaviors.",
		},
		{
			tag: "📷 Camera + DOM",
			title: "Camera transitions synced with scroll using ScrollTrigger. HTML elements animate in parallel.",
		},
		{
			tag: "👆🏻 Interactivity",
			title: "Real-time GSAP hover and click effects on 3D objects. Try hovering or clicking on each cube.",
		},
	];

	return (
		<>
			<div id="scroll-container">
				{sections.map((section, i) => (
					<ScrollSection
						key={i}
						index={i}
						tag={section.tag}
						title={section.title}
					/>
				))}
			</div>
			<div className="canvas-container">
				<Canvas
					gl={{ antialias: true }}
					shadows
					camera={{ position: [2, 1.5, 5], fov: 50 }}
				>
					<CameraAnimator />
					<Environment
						files={envHDR}
						resolution={256}
						environmentIntensity={0.5}
					/>
					<hemisphereLight intensity={1} />
					<directionalLight
						castShadow
						position={[5, 10, 5]} // mejor posición
						intensity={1.2}
						shadow-mapSize-width={1024}
						shadow-mapSize-height={1024}
						shadow-camera-far={20}
						shadow-camera-left={-10}
						shadow-camera-right={10}
						shadow-camera-top={10}
						shadow-camera-bottom={-10}
					/>
					<AnimatedBoxes />
					<color attach="background" args={["#111"]} />
					<mesh
						receiveShadow
						rotation-x={-Math.PI / 2}
						position={[0, -0.5, 0]}
					>
						<planeGeometry args={[20, 20]} />
						<meshStandardMaterial
							roughness={0.3}
							metalness={0.8}
							color={"white"}
							opacity={1}
						/>
					</mesh>
					<Sky rayleigh={0} sunPosition={1}></Sky>
				</Canvas>
			</div>
		</>
	);
}

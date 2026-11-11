import React from "react";

export default function Leaderboard() {
	return (
		<main style={styles.screen}>
			<section style={styles.card}>
				<p style={styles.eyebrow}>OUTAGE SIMULATOR</p>
				<h1 style={styles.title}>Keep the lights on.</h1>
				<p style={styles.description}>
					Make critical decisions, manage the grid, and restore power.
				</p>
				<a href="/app" style={styles.button}>
					Start simulation <span aria-hidden="true">→</span>
				</a>
			</section>
		</main>
	);
}

const styles: Record<string, React.CSSProperties> = {
	screen: {
		minHeight: "100vh",
		display: "grid",
		placeItems: "center",
		padding: "2rem",
		boxSizing: "border-box",
		color: "#f8fafc",
		background:
			"radial-gradient(circle at 75% 20%, #164e63 0, transparent 35%), linear-gradient(135deg, #0f172a, #111827)",
		fontFamily: "Inter, system-ui, sans-serif",
	},
	card: {
		width: "min(100%, 620px)",
		textAlign: "center",
	},
	eyebrow: {
		color: "#67e8f9",
		fontSize: "0.8rem",
		fontWeight: 700,
		letterSpacing: "0.2em",
	},
	title: {
		margin: "1rem 0",
		fontSize: "clamp(2.75rem, 8vw, 5rem)",
		lineHeight: 1.05,
	},
	description: {
		margin: "0 auto 2rem",
		maxWidth: "460px",
		color: "#cbd5e1",
		fontSize: "1.1rem",
		lineHeight: 1.7,
	},
	button: {
		display: "inline-flex",
		alignItems: "center",
		gap: "0.75rem",
		padding: "0.9rem 1.4rem",
		borderRadius: "0.65rem",
		background: "#06b6d4",
		color: "#082f49",
		fontWeight: 700,
		textDecoration: "none",
	},
};

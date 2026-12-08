import React from "react";
import LeaderboardEntry from "./classes/LeaderboardEntry";

type LeaderboardProps = {
	entries: LeaderboardEntry[];
};

export default function Leaderboard({ entries }: LeaderboardProps) {
	const sorted = [...entries].sort((a, b) => b.score - a.score);

	return (
		<main style={styles.screen}>
			<aside style={styles.sidebar}>
				<h2 style={styles.eyebrow}>LEADERBOARD</h2>
				{sorted.length === 0 ? (
					<p style={styles.empty}>No scores yet.</p>
				) : (
					<ol style={styles.list}>
						{sorted.map((entry, i) => (
							<li style={styles.entry} key={`${entry.name}-${i}`}>
								<span style={styles.rank}>#{i + 1}</span>
								<span style={styles.name}>{entry.name}</span>
								<span style={styles.score}>{entry.score}</span>
							</li>
						))}
					</ol>
				)}
			</aside>

			<div style={styles.content}>
				<section style={styles.card}>
					<p style={styles.eyebrow}>OUTAGE SIMULATOR</p>
					<h1 style={styles.title}>Keep the lights on.</h1>
					<p style={styles.description}>
						Make critical decisions, manage the grid, and restore power.
					</p>
					<div style={styles.actions}>
						<a href="/app" style={styles.button}>
							Start simulation <span aria-hidden="true">→</span>
						</a>
						<a href="/tutorial" style={styles.button}>
							How To Play <span aria-hidden="true">→</span>
						</a>
					</div>
				</section>
			</div>
			
		</main>
	);
}

const styles: Record<string, React.CSSProperties> = {
	screen: {
		minHeight: "100vh",
		display: "grid",
		gridTemplateColumns: "280px 1fr",
		boxSizing: "border-box",
		color: "#f8fafc",
		background:
			"radial-gradient(circle at 75% 20%, #164e63 0, transparent 35%), linear-gradient(135deg, #0f172a, #111827)",
		fontFamily: "Inter, system-ui, sans-serif",
	},
	sidebar: {
		background: "rgba(15, 23, 42, 0.7)",
		borderRight: "1px solid #1e293b",
		padding: "2rem 1.25rem",
		overflowY: "auto",
		boxSizing: "border-box",
	},
	list: {
		listStyle: "none",
		margin: 0,
		padding: 0,
		display: "flex",
		flexDirection: "column",
		gap: "0.5rem",
	},
	entry: {
		display: "flex",
		alignItems: "center",
		gap: "0.75rem",
		padding: "0.7rem 0.9rem",
		borderRadius: "0.5rem",
		background: "#1e293b",
	},
	rank: {
		width: "2rem",
		color: "#94a3b8",
		fontWeight: 700,
	},
	name: {
		flex: 1,
		minWidth: 0,
	},
	score: {
		color: "#67e8f9",
		fontWeight: 700,
		fontVariantNumeric: "tabular-nums",
	},
	empty: {
		color: "#94a3b8",
	},
	content: {
		display: "grid",
		placeItems: "center",
		padding: "2rem",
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
	actions: {
		display: "flex",
		flexWrap: "wrap",
		justifyContent: "center",
		gap: "1rem",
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

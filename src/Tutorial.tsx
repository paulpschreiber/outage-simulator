import React from "react";
import LeaderboardEntry from "./classes/LeaderboardEntry";




export default function HowToPlay(){




    return (

        <main style={styles.screen}>

			<div style={styles.content}>
				<section style={styles.card}>
					<p style={styles.eyebrow}>OUTAGE SIMULATOR</p>
                    <img src="./src/sample.png" alt="image"></img>
					<p style={styles.description}>
					The goal is to restore as many outages as possible within the time limit<br/><br/>
                    Click on a crew under the 'Crews' tab to open the option to assign a storm to the selected crew.<br/><br/>
                    Keep in mind that each crew has their own unique Efficiency and Cost.<br/><br/>
                    Once the time is up, you will be given a score based on how well you did.
					</p>
					<a href="." style={styles.button}>
						Back <span aria-hidden="true">→</span>
					</a>

				</section>
			</div>
			
		</main>




    )
}

const styles: Record<string, React.CSSProperties> = {//clone from leaderboard because import wouldnt work for some reason
    screen: {
        minHeight: "100vh",
        display: "grid",
        //gridTemplateColumns: "280px 1fr",
        boxSizing: "border-box",
        color: "#f8fafc",
        background:
            "radial-gradient(circle at 75% 20%, #164e63 0, transparent 35%), linear-gradient(135deg, #0f172a, #111827)",
        fontFamily: "Inter, system-ui, sans-serif",
    },

    content: {
        display: "grid",
        placeItems: "left",
        padding: "2rem",
    },
    card: {
        width: "min(100%, 620px)",
        textAlign: "left",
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
        //maxWidth: "460px",
        color: "#cbd5e1",
        fontSize: "1.0rem",
        lineHeight: 1.7,
    },
    button: {
        display: "inline-flex",
        alignItems: "left",
        gap: "0.75rem",
        padding: "0.9rem 1.4rem",
        borderRadius: "0.65rem",
        background: "#06b6d4",
        color: "#082f49",
        fontWeight: 700,
        textDecoration: "none",
    },
};
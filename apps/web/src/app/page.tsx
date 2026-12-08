import InquiryForm from "@/components/InquiryForm";
import SiteHeader from "@/components/SiteHeader";
import BergenStory from "@/components/BergenStory";

export default function HomePage() {
  return (
    <main>
        <section className="hero-field">
          <SiteHeader />
          <div className="hero-layout page-width">
            <div className="hero-copy">
              <h1>Find the words<br />that bring us <span>closer.</span></h1>
              <p>One phrase can make a new place feel familiar. TranslatoX helps you find it in English, Norwegian, and Finnish.</p>
              <a className="button button-lime" href="/translate">
                Try the translator <span aria-hidden="true">↗</span>
              </a>
              <div className="hero-languages" aria-label="Available languages">
                <span>English</span><i aria-hidden="true" /><span>Norsk</span><i aria-hidden="true" /><span>Suomi</span>
              </div>
            </div>
            <div className="route-art" aria-label="A sample phrase traveling from English to Norwegian and Finnish">
              <div className="route-art-top"><span>PHRASE / 001</span><span className="live-dot">● <b>IN TRANSLATION</b></span></div>
              <div className="route-node route-node-en">
                <span className="route-language">ENGLISH <b>EN</b></span>
                <strong>Shall we<br />go together?</strong>
                <span className="route-note">A small invitation.</span>
              </div>
              <div className="route-stem" aria-hidden="true"><span>↘</span><span>↙</span></div>
              <div className="route-branches">
                <div className="route-node route-node-no">
                  <span className="route-language">NORSK <b>NO</b></span>
                  <strong>Skal vi gå<br />sammen?</strong>
                </div>
                <div className="route-node route-node-fi">
                  <span className="route-language">SUOMI <b>FI</b></span>
                  <strong>Mennäänkö<br />yhdessä?</strong>
                </div>
              </div>
              <div className="route-art-bottom">
                <span><span className="sound-mark">)))</span> Hear every side of it</span>
                <span>EN <b>—</b> NO <b>—</b> FI</span>
              </div>
            </div>
          </div>
          <div className="hero-bottom page-width">
            <span>Words for wherever you’re going.</span>
            <span className="scroll-cue">SCROLL TO EXPLORE <i aria-hidden="true">↓</i></span>
          </div>
        </section>

        <section className="manifesto page-width" id="about">
          <h2>Not just a translation.<br /><span>A way in.</span></h2>
          <div className="manifesto-aside">
            <p>Write or speak a phrase. Hear it in another language. Keep the ones you want to carry with you.</p>
            <a className="text-link" href="/translate">Explore the translator <span aria-hidden="true">↗</span></a>
          </div>
          <div className="manifesto-ribbon" aria-label="Translation steps">
            <span>WRITE OR SPEAK</span><i aria-hidden="true">→</i><span>MAKE IT YOURS</span><i aria-hidden="true">→</i><span>KEEP THE PHRASES</span>
          </div>
        </section>

        <section className="conversation-story page-width" aria-labelledby="conversation-story-title">
          <div className="conversation-story-copy">
            <h2 id="conversation-story-title">Listen first.<br /><span>Keep the words.</span></h2>
            <p>Start a live conversation only when you choose. Read the original words beside supported translations, label speakers yourself, and play a translation with a voice already on your device.</p>
            <a className="text-link" href="/listen">Explore live conversation <span aria-hidden="true">↗</span></a>
          </div>
          <ol className="conversation-story-steps">
            <li><strong>Start when ready</strong><span>Listening is foreground-only and stops when you leave the screen.</span></li>
            <li><strong>Keep the original</strong><span>English, Norwegian, and Finnish can be translated; other speech stays untranslated.</span></li>
            <li><strong>Share only when ready</strong><span>Review your session transcript, then share it yourself using your device’s share sheet.</span></li>
          </ol>
        </section>

        <BergenStory />

        <section className="build-section" id="build">
          <div className="build-inner page-width">
            <div className="build-graphic" aria-hidden="true">
              <div className="build-graphic-word">Hei!</div>
              <div className="build-graphic-orbit orbit-one" />
              <div className="build-graphic-orbit orbit-two" />
              <div className="build-graphic-label">A GOOD<br />PLACE TO<br />START.</div>
              <span className="build-graphic-tag">EN ↔ NO ↔ FI</span>
            </div>
            <div className="build-copy">
              <h2>Made with people<br />who love <span>language.</span></h2>
              <p>TranslatoX is growing from a small idea into a useful tool. There’s room for translators, makers, and curious learners to help decide what it becomes.</p>
              <a className="button button-blue" href="#inquiry">Help build TranslatoX <span aria-hidden="true">↘</span></a>
              <div className="contributor-roles">
                <span>Translation</span><span>Development</span><span>Accessibility</span><span>Ideas welcome</span>
              </div>
            </div>
          </div>
        </section>

        <section className="open-roles page-width" id="open-roles" aria-labelledby="open-roles-title">
          <div className="open-roles-intro">
            <h2 id="open-roles-title">Open roles for the work ahead.</h2>
            <p>We’re looking for a small group of thoughtful people to make TranslatoX more useful, welcoming, and trustworthy.</p>
            <p className="roles-note">These are early-stage opportunities. Scope, availability, and any compensation are discussed with each contributor before work begins.</p>
            <a className="text-link" href="#inquiry">Ask about a role <span aria-hidden="true">↘</span></a>
          </div>
          <article className="open-roles-list" aria-label="Current contributor roles">
            <div><h3>Customer support</h3><p>Help people get unstuck and turn feedback into clear product improvements.</p></div>
            <div><h3>Community moderators</h3><p>Set a welcoming tone, guide discussions, and help keep the community safe.</p></div>
            <div><h3>A few developers</h3><p>Build reliable web and Android experiences, including accessibility and language tools.</p></div>
            <div><h3>Art and design</h3><p>Shape the visual identity, illustrations, and practical interface details.</p></div>
            <div><h3>Language contributors</h3><p>Review and create useful phrases for English, Norwegian, and Finnish.</p></div>
          </article>
        </section>

        <section className="faq-section page-width" aria-labelledby="faq-title">
          <div className="faq-heading">
            <h2 id="faq-title">A few useful details.</h2>
            <p>Simple answers about the current early-access build.</p>
          </div>
          <div className="faq-list">
            <details>
              <summary>Which languages can TranslatoX translate?</summary>
              <p>English, Norwegian, and Finnish. Choose “Other — don’t translate” in live conversation to keep speech as original text without sending it to the translation service.</p>
            </details>
            <details>
              <summary>Does live conversation record people?</summary>
              <p>Listening starts only after you press Start and stops when you press Stop, leave the screen, or background the Android app. The speech-recognition service on your device or browser processes audio; TranslatoX does not save raw audio. Use it with everyone’s knowledge and consent.</p>
            </details>
            <details>
              <summary>Can I join the project?</summary>
              <p>We’re inviting early contributors in customer support, community moderation, development, art and design, and language work. Scope and any compensation are discussed before work begins.</p>
            </details>
          </div>
        </section>

        <section className="inquiry-section page-width" id="inquiry">
          <div className="inquiry-heading">
            <h2>Have a thought<br />to <span>share?</span></h2>
            <p>Tell us what you’re interested in, what you’ve noticed, or how you’d like to help. Every note goes to the project team.</p>
            <a className="inquiry-email" href="mailto:toni.salmi1986@gmail.com">toni.salmi1986@gmail.com <span aria-hidden="true">↗</span></a>
          </div>
          <InquiryForm />
        </section>

        <footer className="site-footer page-width">
          <a className="brand-lockup" href="/" aria-label="TranslatoX home"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span><span>TranslatoX</span></a>
          <span>English · Norsk · Suomi</span>
          <span><a href="/privacy">Privacy</a> · Small words. New worlds.</span>
        </footer>
    </main>
  );
}

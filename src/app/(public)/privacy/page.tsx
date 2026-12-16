export const metadata = { title: "Privacy Policy · BestLife" };

const H = ({ children }: { children: React.ReactNode }) => <h2 className="pt-4 text-lg font-semibold">{children}</h2>;

export default function Privacy() {
  return (
    <article className="space-y-3 text-sm">
      <h1 className="text-3xl font-bold">Privacy Policy</h1>
      <p className="text-muted">Last updated: draft. This is a starting template and must be reviewed by a legal professional before the app is released.</p>

      <H>What we collect</H>
      <p><b>Account:</b> name, email, optional phone number, optional profile photo (visible to you and our support team), and your password (stored hashed by our authentication provider).</p>
      <p><b>Health and fitness details you enter:</b> sex, age, weight, height, activity level, goals, and what you log (drinks, meals, workouts, weight, schedule, settings).</p>
      <p><b>Assistant chats:</b> messages you send to the AI assistant and its replies.</p>
      <p><b>Support:</b> messages you send to support and our replies.</p>
      <p><b>Usage:</b> when you last used the app.</p>

      <H>Why we use it</H>
      <p>To run the app: calculate your daily goals, save your progress, sync it across your devices, send the reminders you turn on, answer support requests, and keep the service secure.</p>

      <H>Who can see it</H>
      <p>Only you can read your logs. Our admin team sees totals (for example the number of users) and your account details to run and support the service; opening an individual account is recorded in an audit log. We do not sell your data.</p>

      <H>Service providers</H>
      <p>Your data is stored with Supabase. Assistant messages are processed by an AI provider (Anthropic) to produce replies; they are sent without your name or email.</p>

      <H>Your choices</H>
      <p>You can edit your details in the app at any time and delete your account from Settings → Delete account. Deleting your account permanently removes your profile and all your logs.</p>

      <H>Not medical advice</H>
      <p>BestLife gives general wellness estimates. It is not a medical service. Talk to a professional before changing your diet or exercise, especially if you have a health condition.</p>

      <H>Children</H>
      <p>BestLife is not intended for children under 13.</p>

      <H>Contact</H>
      <p>Use Help &amp; support inside the app.</p>
    </article>
  );
}

export const metadata = { title: "Terms of Use · BestLife" };

const H = ({ children }: { children: React.ReactNode }) => <h2 className="pt-4 text-lg font-semibold">{children}</h2>;

export default function Terms() {
  return (
    <article className="space-y-3 text-sm">
      <h1 className="text-3xl font-bold">Terms of Use</h1>
      <p className="text-muted">Last updated: draft. This is a starting template and must be reviewed by a legal professional before the app is released.</p>

      <H>Using BestLife</H>
      <p>BestLife helps you track activity, hydration and food. You must provide accurate information and keep your login private. You are responsible for what happens under your account.</p>

      <H>Not medical advice</H>
      <p>Goals, calorie and water targets, and assistant suggestions are general estimates. They are not medical advice, diagnosis or treatment. Consult a qualified professional before starting a diet or exercise program. Stop exercising and seek help if you feel unwell.</p>

      <H>Acceptable use</H>
      <p>Do not misuse the service, try to access other people&apos;s data, or interfere with its operation. We may suspend accounts that break these terms.</p>

      <H>Your content</H>
      <p>The data and messages you enter remain yours. You allow us to store and process them to provide the service, as described in the Privacy Policy.</p>

      <H>Availability and changes</H>
      <p>The service is provided &ldquo;as is&rdquo;. We may change or discontinue features, and we may update these terms; continued use means you accept the updated terms.</p>

      <H>Ending your account</H>
      <p>You can delete your account at any time from Settings → Delete account.</p>
    </article>
  );
}

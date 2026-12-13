export default function TermsContent() {
  const section = { marginTop: '1.1rem' };
  const heading = { fontWeight: 800, fontSize: '0.95rem', color: '#0f172a', marginBottom: '0.3rem' };
  const body = { lineHeight: 1.65, color: '#334155', fontSize: '0.9rem', margin: 0 };

  return (
    <div>
      <h2 className="page-title" style={{ fontSize: '1.4rem', marginBottom: '0.25rem' }}>
        TERMS AND CONDITIONS
      </h2>
      <p style={{ ...body, color: '#64748b' }}>Last updated: December 2026</p>

      <div style={section}>
        <div style={heading}>1. Acceptance of terms</div>
        <p style={body}>
          By creating an account or using CraveMatch, you agree to these Terms and Conditions. If
          you do not agree, please do not register or use the service.
        </p>
      </div>

      <div style={section}>
        <div style={heading}>2. Your account</div>
        <p style={body}>
          You must register with a real Gmail address and a unique username. You are responsible
          for keeping your password private and for all activity under your account. Do not share
          your verification codes with anyone.
        </p>
      </div>

      <div style={section}>
        <div style={heading}>3. Group lobbies and shared information</div>
        <p style={body}>
          When you join a lobby, other members can see your username and the preferences you enter,
          such as your budget, foods and drinks you want to try, and foods you avoid. Only enter
          information you are comfortable sharing with your group.
        </p>
      </div>

      <div style={section}>
        <div style={heading}>4. Acceptable use</div>
        <p style={body}>
          You agree not to misuse CraveMatch, including attempting to access other users&apos;
          accounts, disrupting the service, posting harmful or offensive content, or using the
          service for anything unlawful.
        </p>
      </div>

      <div style={section}>
        <div style={heading}>5. Restaurant information and recommendations</div>
        <p style={body}>
          Restaurant details, prices, photos and match results are suggestions based on available
          data and on what your group entered, and some may be generated with AI. They may be
          incomplete or out of date. Please confirm opening hours, prices and dietary or allergy
          information directly with the restaurant before you go.
        </p>
      </div>

      <div style={section}>
        <div style={heading}>6. Privacy</div>
        <p style={body}>
          We store the information needed to run the service, including your username, Gmail
          address, an encrypted version of your password, and your lobby activity. We use your
          Gmail address to send verification codes. CraveMatch may use third-party services, such
          as Google services, to provide maps data and AI features.
        </p>
      </div>

      <div style={section}>
        <div style={heading}>7. Changes to these terms</div>
        <p style={body}>
          We may update these terms from time to time. Continuing to use CraveMatch after changes
          means you accept the updated terms.
        </p>
      </div>

      <div style={section}>
        <div style={heading}>8. Contact</div>
        <p style={body}>
          Questions about these terms? Contact the CraveMatch team through your project group.
        </p>
      </div>
    </div>
  );
}
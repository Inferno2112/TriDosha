import { Link } from 'react-router-dom';
export default function NextSteps({ item }) {
  const symptoms = item.parsed.symptoms;
  const cold = symptoms.includes('cold'),
    head = symptoms.includes('headache');
  const [title, reference] = symptoms.includes('cough')
    ? ['Cough in the classical text', '6.18.1']
    : symptoms.includes('fever')
      ? ['Fever in the classical text', '2.1.1']
      : /sleep|insomnia|fatigue|stress/.test(symptoms.join(' '))
        ? ['Sleep and daily wellbeing', '1.21.36']
        : /digest|acidity|bloat/.test(symptoms.join(' '))
          ? ['Food and digestion', '1.5.3']
          : ['How Charaka describes the doshas', '1.1.57'];
  const reading = {
    '6.18.1':
      'Charaka uses the term kāsa for cough and devotes a chapter to it. Record when your cough starts and what makes it worse to discuss with your doctor.',
    '2.1.1':
      'The text introduces fever as jvara. Keep a record of measured temperatures and how long the fever lasts for your clinician.',
    '1.21.36':
      'The text connects sleep with wellbeing and strength. In your next check-in, compare your sleep schedule with how rested you feel.',
    '1.5.3':
      'The text connects the amount eaten with digestive capacity, called agni. Note when you eat and how you feel afterwards. Share persistent changes with a clinician.',
    '1.1.57':
      'The text names three bodily doshas, Vata, Pitta and Kapha. A symptom alone cannot establish your constitution or diagnose a condition.',
  };
  return (
    <section className="td-card space-y-4">
      <h2 className="font-serif text-3xl">Next steps</h2>
      {cold && (
        <p>
          For a common cold, rest and drink fluids.{' '}
          <a className="underline" href="https://www.nhs.uk/conditions/common-cold/">
            NHS cold guidance
          </a>
        </p>
      )}
      {head && (
        <p>
          For a mild headache, drink water and keep a note of possible triggers.{' '}
          <a className="underline" href="https://www.nhs.uk/symptoms/headaches/">
            NHS headache guidance
          </a>
        </p>
      )}
      <p>
        Check in again if your symptoms change. Bring your timeline and any reports to a doctor if
        symptoms persist or worsen.
      </p>
      <div className="rounded-xl bg-[#f1f5e9] p-5">
        <p className="td-kicker">From the Charaka Samhita · CS {reference}</p>
        <h3 className="my-2 font-serif text-xl">{title}</h3>
        <p className="mb-3 text-sm">{reading[reference]}</p>
        <Link
          className="font-semibold underline"
          state={{
            prompt: 'Explain CS ' + reference + ' in plain language as historical context only.',
          }}
          to="/chat"
        >
          Ask about this passage →
        </Link>
      </div>
      <Link className="inline-block font-semibold underline" to="/meals">
        Plan meals for the week
      </Link>
    </section>
  );
}

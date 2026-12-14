import { Button } from '@astryxdesign/core/Button';
import { garage } from '@/config/garage';

export default function Home() {
  return (
    <main>
      <h1>{garage.name}</h1>
      <p>{garage.tagline}</p>
      <p>{garage.openingHours} · {garage.phone}</p>
      <ul>
        {garage.services.map((service) => (
          <li key={service.id}>
            {service.name} — {garage.currency}{' '}
            {service.priceLkr.toLocaleString()}
          </li>
        ))}
      </ul>
      <Button label="Book a service" variant="primary" />
    </main>
  );
}
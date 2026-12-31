import React from 'react';
import { Check } from 'lucide-react';

const STEPS = [
  { num: 1, label: 'Cart' },
  { num: 2, label: 'Address' },
  { num: 3, label: 'Payment' },
  { num: 4, label: 'Summary' },
];

export default function CheckoutStepper({ activeStep = 1 }) {
  return (
    <div className="stepper" aria-label="Checkout progress">
      {STEPS.map((s, idx) => {
        const isDone = s.num < activeStep;
        const isActive = s.num === activeStep;
        return (
          <div key={s.num} className="stepper-step">
            {idx < STEPS.length - 1 && (
              <div className={`stepper-line ${isDone ? 'done' : ''}`} />
            )}
            <div className={`stepper-circle ${isDone ? 'done' : isActive ? 'active' : ''}`}>
              {isDone ? <Check size={15} strokeWidth={3} /> : s.num}
            </div>
            <span className={`stepper-label ${isDone ? 'done' : isActive ? 'active' : ''}`}>
              {s.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

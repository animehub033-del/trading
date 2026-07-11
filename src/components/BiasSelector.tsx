import type { BiasOption } from '../types';

interface BiasSelectorProps {
  value: BiasOption;
  onChange: (value: BiasOption) => void;
  options: BiasOption[];
  disabled?: boolean;
}

export const BiasSelector = ({ value, onChange, options, disabled = false }: BiasSelectorProps) => {
  return (
    <div className="bias-selector" role="group" aria-label="Bias selection">
      {options.map((option) => {
        const isActive = value === option;

        return (
          <button
            key={option}
            type="button"
            className={`selector-option${isActive ? ' active' : ''}${disabled ? ' locked' : ''}`}
            onClick={() => onChange(option)}
            aria-pressed={isActive}
            disabled={disabled}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
};

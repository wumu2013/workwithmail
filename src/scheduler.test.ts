import { Scheduler } from './scheduler';

describe('Scheduler', () => {
  describe('parseInterval', () => {
    it('should parse seconds', () => {
      expect(Scheduler.parseInterval('30s')).toBe(30000);
    });

    it('should parse minutes', () => {
      expect(Scheduler.parseInterval('5m')).toBe(300000);
    });

    it('should parse hours', () => {
      expect(Scheduler.parseInterval('1h')).toBe(3600000);
    });

    it('should default to 5 minutes for invalid input', () => {
      expect(Scheduler.parseInterval('invalid')).toBe(300000);
    });

    it('should handle plain number as minutes', () => {
      expect(Scheduler.parseInterval('10')).toBe(600000);
    });
  });
});

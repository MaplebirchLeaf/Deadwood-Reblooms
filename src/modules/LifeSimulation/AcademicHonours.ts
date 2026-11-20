// ./src/modules/LifeSimulation/AcademicHonours.ts

type AcademicHonourSubject = 'science' | 'maths' | 'english' | 'history';

class AcademicHonours {
  public has(subject: AcademicHonourSubject): boolean {
    switch (subject) {
      case 'science':
        return V.scienceprojectwon === 1;
      case 'maths':
        return V.mathsprojectwon === 1;
      case 'english':
        return V.englishPlayWell === 1;
      case 'history':
        return V.LifeSimulation?.history_project?.status === 'won';
    }
  }
}

export default AcademicHonours;

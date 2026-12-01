import Relationships from '../../modules/DeadwoodReblooms/Relationships';
import scripts from '../../assets/life-simulation/phone.yaml';

export default function Phone(core: typeof maplebirch): void {
  const phone = core.get('Equipment')?.phone;
  const life = core.get('LifeSimulation');
  if (!phone || !life) return;
  phone.contacts.add(scripts, {
    Doren: {
      name: '多伦',
      reaction: Relationships.conversation,
      questions: ['training', 'chat'],
      present: () => V.passage === 'Deadwood Reblooms Life Simulation Gym Doren' && life.gym.dorenPresent && V.LifeSimulation.gym.doren_interaction_day !== Time.days && V.exposed <= 0,
      reply: () => {
        if (C.npc.Doren.state !== 'active' || Time.schoolTime || Time.hour < 8 || Time.hour >= 21) return;
        if (V.LifeSimulation.gym.sessions_today >= 3) return 'rest';
        return V.tiredness >= 1500 ? 'tired' : 'pace';
      }
    },
    Winter: {
      name: '温特',
      questions: ['notes', 'chat'],
      known: { notes: () => V.LifeSimulation.history_project.status !== 'none' },
      present: () =>
        ['Deadwood Reblooms History Project Begin', 'Deadwood Reblooms History Project Result'].includes(V.passage) && V.NPCList[0]?.fullDescription === 'Winter' && C.npc.Winter.state === 'active',
      incoming: () => {
        const project = V.LifeSimulation.history_project;
        const delivered = project.lake_notes_at;
        if (!delivered || life.school.exhibition.sketch !== 'delivered' || project.draft || C.npc.Winter.state !== 'active' || Time.hour < 15 || Time.hour >= 18) return;
        if (new DateTime(delivered).dayDifference(Time.date) !== 0 || ['school', 'museum'].includes(V.location)) return;
        if (phone.sms.thread('Winter').some(message => message.topic === 'notes' && message.reply === 'sources' && message.sent_at < delivered))
          return { key: 'exhibition-' + delivered, line: 'label' };
      },
      reply: () => {
        if (C.npc.Winter.state !== 'active' || Time.schoolTime || Time.hour < 9 || Time.hour >= 19) return;
        const project = V.LifeSimulation.history_project;
        if (project.status !== 'ongoing') return 'filed';
        if (project.draft > 0) return 'draft';
        return project.lake_sketch ?? (project.lake_notes_at ? 'waterline' : 'sources');
      }
    }
  });
}

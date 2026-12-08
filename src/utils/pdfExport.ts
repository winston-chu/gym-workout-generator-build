import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { UserProfile, WorkoutPlan } from '../types/workout';

interface JsPdfWithAutoTable extends jsPDF {
  lastAutoTable?: {
    finalY: number;
  };
}

export function exportWorkoutPlanPdf(profile: UserProfile, plan: WorkoutPlan): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' }) as JsPdfWithAutoTable;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  let cursorY = 48;

  const ensureSpace = (neededHeight: number) => {
    if (cursorY + neededHeight > pageHeight - 48) {
      doc.addPage();
      cursorY = 48;
    }
  };

  // Document Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  doc.text('Gym Workout Generator', margin, cursorY);

  cursorY += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(194, 65, 12);
  doc.text(plan.recommendedSplit, margin, cursorY);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  const dateLabel = `Generated ${new Date().toLocaleDateString()}`;
  doc.text(dateLabel, pageWidth - margin, cursorY, { align: 'right' });

  cursorY += 12;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, cursorY, pageWidth - margin, cursorY);
  cursorY += 18;

  // User Fitness Profile
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('User Fitness Profile', margin, cursorY);
  cursorY += 8;

  const equipmentLabel =
    profile.availableEquipment === 'Custom equipment'
      ? `Custom (${profile.customEquipment})`
      : String(profile.availableEquipment);

  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      fontSize: 9,
      cellPadding: 6,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.5,
    },
    headStyles: {
      fillColor: [248, 250, 252],
      textColor: [71, 85, 105],
      fontStyle: 'bold',
    },
    body: [
      ['Age', String(profile.age), 'Experience', String(profile.trainingExperience)],
      ['Fitness Goal', profile.fitnessGoal, 'Equipment', equipmentLabel],
      [
        'Training Frequency',
        `${profile.trainingFrequency} days / week`,
        'Target Duration',
        `${profile.workoutDuration} min / session`,
      ],
      [
        'Additional Details',
        profile.additionalDetails ? profile.additionalDetails : 'None specified',
        'Split Rationale',
        plan.splitRationale,
      ],
    ],
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 95 },
      1: { cellWidth: 165 },
      2: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 95 },
      3: { cellWidth: 'auto' },
    },
  });

  cursorY = (doc.lastAutoTable?.finalY ?? cursorY) + 22;

  // Weekly Schedule Overview
  ensureSpace(120);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Weekly Schedule Overview', margin, cursorY);
  cursorY += 8;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 5,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.5,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    head: [['Day', 'Status', 'Session Focus']],
    body: plan.weeklySchedule.map((day) => [
      day.dayName,
      day.isTrainingDay ? `Training (Day ${day.trainingDayNumber ?? ''})` : 'Rest & Recovery',
      day.sessionTitle,
    ]),
  });

  cursorY = (doc.lastAutoTable?.finalY ?? cursorY) + 24;

  // Training Days & Exercises
  for (const day of plan.trainingDays) {
    ensureSpace(120);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(`Day ${day.dayNumber}: ${day.focus}`, margin, cursorY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${day.dayName}  |  Est. Duration: ${day.estimatedDurationMinutes} min`,
      pageWidth - margin,
      cursorY,
      { align: 'right' }
    );
    cursorY += 8;

    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin },
      theme: 'striped',
      styles: {
        fontSize: 8.5,
        cellPadding: 5,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
        lineWidth: 0.5,
      },
      headStyles: {
        fillColor: [234, 88, 12],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      head: [['Exercise', 'Targeted Muscles', 'Sets', 'Reps', 'Rest', 'Notes']],
      body: day.exercises.map((ex) => [
        ex.name,
        ex.targetedMuscles,
        String(ex.sets),
        ex.reps,
        ex.restPeriod,
        ex.notes || '-',
      ]),
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 115 },
        1: { cellWidth: 105 },
        2: { halign: 'right', cellWidth: 32 },
        3: { halign: 'right', cellWidth: 48 },
        4: { halign: 'right', cellWidth: 52 },
        5: { cellWidth: 'auto' },
      },
    });

    cursorY = (doc.lastAutoTable?.finalY ?? cursorY) + 22;
  }

  // Three Personalized Workout Tips
  ensureSpace(130);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Personalized Workout Tips', margin, cursorY);
  cursorY += 14;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  plan.workoutTips.slice(0, 3).forEach((tip, index) => {
    const wrapped = doc.splitTextToSize(`${index + 1}. ${tip}`, pageWidth - margin * 2);
    ensureSpace(wrapped.length * 13 + 8);
    doc.text(wrapped, margin, cursorY);
    cursorY += wrapped.length * 13 + 6;
  });

  // Disclaimer
  cursorY += 8;
  const disclaimerText =
    plan.disclaimer ||
    'This application provides general fitness guidance and does not replace qualified personal trainers or healthcare professionals.';
  const wrappedDisclaimer = doc.splitTextToSize(
    `Disclaimer: ${disclaimerText}`,
    pageWidth - margin * 2
  );
  ensureSpace(wrappedDisclaimer.length * 12 + 20);
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, cursorY, pageWidth - margin, cursorY);
  cursorY += 14;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(wrappedDisclaimer, margin, cursorY);

  const safeGoal = profile.fitnessGoal
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 28);
  doc.save(`workout-plan-${safeGoal || 'personalized'}.pdf`);
}

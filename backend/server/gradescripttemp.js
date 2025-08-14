import GoogleConnector from './utils/GoogleConnector.js'
import fs from 'fs'
import * as csv from 'csv-string';
import { sleep } from './utils/utils.js'
import PATHS from './paths.js'
import * as settings from './quarter-settings.js'

const SESSION_NAME_MAP = {
    'PAP-2025-Spring-L4-FE-G1': 'PAP-2025-Spring-L4-G3',
    'PAP-2025-Spring-L2-HTML-CSS': 'PAP-2025-Spring-L2-G1',
    'PAP-2025-Spring-L3-JS-G1': 'PAP-2025-Spring-L3-G2',
    'PAP-2025-Spring-L6-FS-G1': 'PAP-2025-Spring-L6-G4',
};

const { GRADE_PATH } = settings.SPRING_25;
const gradeOutput = PATHS.OUTPUT_PATH;

async function readCSV(csvFileName) {
    let assignments = appendAssignments(csvFileName);
    let grades = appendGrades(csvFileName);
    return [grades, assignments];
}

export async function getGradesCSV() {
    let gradesOutput = '';
    let assignmentsOutput = '';

    const files = fs.readdirSync(GRADE_PATH);
    for (let file of files) {
        let data = await readCSV(GRADE_PATH + file);
        gradesOutput += data[0];
        assignmentsOutput += data[1];
        await sleep(4000);
    }

    fs.writeFileSync(gradeOutput + "/assignment_ali.csv", assignmentsOutput);
    fs.writeFileSync(gradeOutput + "/grades_ali.csv", gradesOutput);

    return [gradesOutput, assignmentsOutput];
}

getGradesCSV();
export default getGradesCSV;

function appendAssignments(fileName) {
    const data = csv.parse(fs.readFileSync(fileName, 'utf-8'));
    let output = '';

    data[0].forEach((col, i) => {
        if (data[1][i] === '' || i < 4) return;

        let name = col;
        let smolName = name.toLowerCase();
        let type = smolName.includes('quiz') ? 'Quiz' :
                   smolName.includes('exam') ? 'Exam' : 'Practice';
        let maxPoints = Number(data[1][i]);
        let session = fileName.replace('.csv', '').substring(fileName.indexOf('PAP'));
        session = SESSION_NAME_MAP[session] || session;

        if (Number.isNaN(maxPoints)) return;

        output += `${name},${session},${type},${maxPoints}\n`;
    });

    return output;
}

function appendGrades(fileName) {
    const data = csv.parse(fs.readFileSync(fileName, 'utf-8'));
    let session = fileName.replace('.csv', '').substring(fileName.indexOf('PAP'));
    session = SESSION_NAME_MAP[session] || session;

    let output = '';

    data[0].forEach((col, colNum) => {
        if (data[2][colNum] === '' || data[1][colNum] === '(read only)' || colNum < 4) return;

        let assignmentName = col;
        let maxPoints = Number(data[1][colNum]);

        data.forEach((row, rowNum) => {
            if (rowNum < 2 || Number.isNaN(Number(row[colNum]))) return;

            let rawName = row[0].toLowerCase().trim();
            if (!rawName.includes('ali') || !rawName.includes('elfarahaty')) return;

            output += `Ali Elfarahaty,${session},${assignmentName},${Number(row[colNum])},${maxPoints}\n`;
        });
    });

    return output;
}

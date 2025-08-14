import GoogleConnector from './utils/GoogleConnector.js'
import fs from 'fs'
import * as csv from 'csv-string';
import { mapName, sleep } from './utils/utils.js'
import PATHS from './paths.js'
import * as settings from './quarter-settings.js'

// remap Canvas session names to desired course codes
const SESSION_NAME_MAP = {
  'PAP-2025-Summer-L1-Python-G1': 'PAP-2025-Summer-L1-2-G1',
  'PAP-2025-Summer-L3-JS':        'PAP-2025-Summer-L3-4-G2',
  'PAP-2025-Summer-L4-FE-G1':     'PAP-2025-Summer-L4-5-G3',
  'PAP-2025-Summer-L5-BE-G1':     'PAP-2025-Summer-L4-5-G3',  // “just 5” maps to L4‑5
  'PAP-2025-Summer-A-L5-BE-G1':   'PAP-2025-Summer-L5-6-G4'  // “A‑5” maps to L5‑6
}

const secretPath     = PATHS.ZOOM_KEY
const sheetPrefix    = 'Group'
const gradeOutput    = PATHS.OUTPUT_PATH

let {
  QUARTER,
  YEAR,
  PROGRAM,
  LEVELS,
  ON_TIME_HOUR,
  ON_TIME_MINUTES,
  ATTENDANCE_PATH,
  GRADE_PATH,
  STUDENTS,
  SPREADSHEET_ID
} = settings.SUMMER_25

// analyze the spreadsheet
async function readCSV(csvFileName) {
  let students     = getStudentsFromGroupList(STUDENTS)
  let assignments  = appendAssignments(csvFileName)
  let grades       = appendGrades(csvFileName, students)
  return [grades, assignments]
}

export async function getGradesCSV() {
  let gradesOutput      = ''
  let assignmentsOutput = ''
  const files = fs.readdirSync(GRADE_PATH)

  for (let file of files) {
    let [gradesChunk, assignsChunk] = await readCSV(GRADE_PATH + file)
    gradesOutput      += gradesChunk
    assignmentsOutput += assignsChunk
    sleep(4000)
  }

  fs.writeFileSync(gradeOutput + "/assignment.csv", assignmentsOutput)
  fs.writeFileSync(gradeOutput + "/grades.csv", gradesOutput)

  return [gradesOutput, assignmentsOutput]
}

getGradesCSV()
export default getGradesCSV

function getStudentsFromGroupList(unparsedStudentsList) {
  return unparsedStudentsList.flat()
}

function appendAssignments(fileName) {
  const data = csv.parse(fs.readFileSync(fileName, 'utf-8'))
  let output = ''

  data[0].forEach((col, i) => {
    if (i < 4 || data[1][i] === '') return

    let name      = col
    let smolName  = name.toLowerCase()
    let type      = smolName.includes('quiz') ? 'Quiz'
                  : smolName.includes('exam') ? 'Exam'
                  : 'Practice'
    let maxPoints = Number(data[1][i])
    let session   = fileName
                  .replace('.csv','')
                  .substring(fileName.indexOf('PAP'))
    session = SESSION_NAME_MAP[session] || session

    if (!Number.isFinite(maxPoints)) return
    output += `${name},${session},${type},${maxPoints}\n`
  })

  return output
}

function appendGrades(fileName, students) {
  const data       = csv.parse(fs.readFileSync(fileName, 'utf-8'))
  const headers    = data[0]
  const emailCol   = headers.findIndex(h => h === 'SIS Login ID')

  // derive and remap session
  let session = fileName
              .replace('.csv','')
              .substring(fileName.indexOf('PAP'))
  session = SESSION_NAME_MAP[session] || session

  let output = ''

  headers.forEach((col, colNum) => {
    if (colNum < 4) return
    if (data[2][colNum] === '' || data[1][colNum] === '(read only)') return

    const assignmentName = col
    const maxPoints      = Number(data[1][colNum])

    data.slice(2).forEach(row => {
      const rawScore = Number(row[colNum])
      if (Number.isNaN(rawScore)) return

      // choose the email if present, else fall back to name-based lookup
      const rawEmail = (emailCol >= 0 ? row[emailCol] : '').trim()
      let studentId
      if (rawEmail.includes('@')) {
        studentId = rawEmail.toLowerCase()
      } else {
        studentId = mapName(students, parseNameFromCSV(row[0]))
      }
      if (!studentId) return

      output += `${studentId},${session},${assignmentName},${rawScore},${maxPoints}\n`
    })
  })

  return output
}

function parseNameFromCSV(name) {
  const tokens = name.split(',').map(s => s.trim().toLowerCase())
  if (tokens.length === 2) {
    return `${tokens[1]} ${tokens[0]}`
  }
  return tokens[0].split(' ')[0]
}

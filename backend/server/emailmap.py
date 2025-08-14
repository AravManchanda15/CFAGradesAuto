import pandas as pd

# Load master and input files
master_df = pd.read_excel("master_file.xlsx")
master_df.columns = master_df.columns.str.strip()

input_df = pd.read_excel("input.xlsx")
input_df.columns = input_df.columns.str.strip()

# Clean up names
master_df['Full Name'] = master_df['Full Name'].str.strip()
input_df['Student'] = input_df['Student'].str.strip()

# Separate Yiting Huang rows
yiting_rows = master_df[master_df['Full Name'] == 'Yiting Huang']
other_rows = master_df[master_df['Full Name'] != 'Yiting Huang']

# Keep only Yiting rows with 2008 email
yiting_rows_2008 = yiting_rows[yiting_rows['Email'].str.contains('2008', na=False)]

# Combine
master_df_filtered = pd.concat([other_rows, yiting_rows_2008], ignore_index=True)

# Merge
merged_df = input_df.merge(
    master_df_filtered[['Full Name', 'Email']].drop_duplicates(),
    left_on='Student',
    right_on='Full Name',
    how='left'
)

# Drop redundant column
merged_df = merged_df.drop(columns=['Full Name'])

# Save
merged_df.to_csv("output_with_emails.csv", index=False)

print("✅ File saved as output_with_emails.csv")

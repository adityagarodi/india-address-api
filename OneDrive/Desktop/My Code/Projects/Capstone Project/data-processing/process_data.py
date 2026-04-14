#!/usr/bin/env python3
"""
Data Processing Script for All India Villages Dataset
Processes Excel files, cleans data, and prepares for database insertion
"""

import os
import pandas as pd
import numpy as np
from pathlib import Path
import re
from tqdm import tqdm
import logging
from dotenv import load_dotenv
import json
from datetime import datetime

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('data_processing.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

class VillageDataProcessor:
    def __init__(self, data_dir, output_dir):
        self.data_dir = Path(data_dir)
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(exist_ok=True)
        
        # Column mappings for different Excel formats
        self.column_mappings = {
            'standard': {
                'Village Name': 'village_name',
                'District': 'district_name',
                'State': 'state_name',
                'Population': 'population',
                'Households': 'households',
                'Area (sq km)': 'area_sq_km',
                'Pin Code': 'pin_code',
                'Male Population': 'male_population',
                'Female Population': 'female_population',
                'Literacy Rate': 'literacy_rate'
            },
            'census_2011': {
                'Name of Village': 'village_name',
                'Name of District': 'district_name',
                'Name of State': 'state_name',
                'Total Population': 'population',
                'Total Number of Households': 'households',
                'Area in sq. km': 'area_sq_km',
                'Pin Code': 'pin_code',
                'Male Population': 'male_population',
                'Female Population': 'female_population'
            }
        }
        
        # State name corrections
        self.state_corrections = {
            'ANDAMAN & NICOBAR ISLANDS': 'Andaman and Nicobar Islands',
            'ANDHRA PRADESH': 'Andhra Pradesh',
            'ARUNACHAL PRADESH': 'Arunachal Pradesh',
            'ASSAM': 'Assam',
            'BIHAR': 'Bihar',
            'CHHATTISGARH': 'Chhattisgarh',
            'GOA': 'Goa',
            'GUJARAT': 'Gujarat',
            'HARYANA': 'Haryana',
            'HIMACHAL PRADESH': 'Himachal Pradesh',
            'JHARKHAND': 'Jharkhand',
            'KARNATAKA': 'Karnataka',
            'KERALA': 'Kerala',
            'MADHYA PRADESH': 'Madhya Pradesh',
            'MAHARASHTRA': 'Maharashtra',
            'MANIPUR': 'Manipur',
            'MEGHALAYA': 'Meghalaya',
            'MIZORAM': 'Mizoram',
            'NAGALAND': 'Nagaland',
            'ODISHA': 'Orissa',
            'PUNJAB': 'Punjab',
            'RAJASTHAN': 'Rajasthan',
            'SIKKIM': 'Sikkim',
            'TAMIL NADU': 'Tamil Nadu',
            'TRIPURA': 'Tripura',
            'UTTAR PRADESH': 'Uttar Pradesh',
            'UTTARAKHAND': 'Uttarakhand',
            'WEST BENGAL': 'West Bengal',
            'DAMAN AND DIU': 'Daman and Diu',
            'DADRA AND NAGAR HAVELI': 'Dadra and Nagar Haveli',
            'LAKSHADWEEP': 'Lakshadweep',
            'PUDUCHERRY': 'Puducherry'
        }
    
    def extract_state_from_filename(self, filename):
        """Extract state name from filename"""
        # Remove prefix and extension
        name = filename.replace('Rdir_2011_', '').replace('.xls', '').replace('.ods', '')
        
        # Replace underscores with spaces and capitalize
        state_name = name.replace('_', ' ').title()
        
        # Apply corrections
        return self.state_corrections.get(state_name.upper(), state_name)
    
    def clean_numeric_value(self, value):
        """Clean and convert numeric values"""
        if pd.isna(value) or value == '':
            return None
        
        if isinstance(value, str):
            # Remove commas, spaces, and special characters
            cleaned = re.sub(r'[^\d.-]', '', str(value))
            try:
                return float(cleaned) if cleaned else None
            except ValueError:
                return None
        
        return float(value) if not pd.isna(value) else None
    
    def clean_text_value(self, value):
        """Clean text values"""
        if pd.isna(value) or value == '':
            return None
        
        # Remove extra whitespace and standardize
        cleaned = str(value).strip()
        return cleaned if cleaned else None
    
    def detect_column_mapping(self, df):
        """Detect which column mapping to use based on column names"""
        columns = [col.strip().upper() for col in df.columns]
        
        for mapping_name, mapping in self.column_mappings.items():
            mapped_columns = [col.strip().upper() for col in mapping.values()]
            if any(col in columns for col in mapped_columns):
                return mapping_name
        
        return 'standard'
    
    def process_excel_file(self, file_path):
        """Process a single Excel file"""
        try:
            logger.info(f"Processing file: {file_path}")
            
            # Read Excel file
            if file_path.suffix == '.ods':
                df = pd.read_excel(file_path, engine='odf')
            else:
                df = pd.read_excel(file_path)
            
            # Extract state from filename
            state_name = self.extract_state_from_filename(file_path.stem)
            
            # Detect column mapping
            mapping_type = self.detect_column_mapping(df)
            mapping = self.column_mappings[mapping_type]
            
            logger.info(f"Using {mapping_type} column mapping for {state_name}")
            
            # Rename columns
            df = df.rename(columns=mapping)
            
            # Add state name if not present
            if 'state_name' not in df.columns:
                df['state_name'] = state_name
            
            # Clean data
            processed_data = []
            
            for _, row in df.iterrows():
                village_data = {
                    'village_name': self.clean_text_value(row.get('village_name')),
                    'district_name': self.clean_text_value(row.get('district_name')),
                    'state_name': self.clean_text_value(row.get('state_name')),
                    'population': self.clean_numeric_value(row.get('population')),
                    'male_population': self.clean_numeric_value(row.get('male_population')),
                    'female_population': self.clean_numeric_value(row.get('female_population')),
                    'households': self.clean_numeric_value(row.get('households')),
                    'area_sq_km': self.clean_numeric_value(row.get('area_sq_km')),
                    'literacy_rate': self.clean_numeric_value(row.get('literacy_rate')),
                    'pin_code': self.clean_text_value(row.get('pin_code')),
                    'census_year': 2011,
                    'data_source': file_path.name
                }
                
                # Validate required fields
                if village_data['village_name'] and village_data['district_name']:
                    processed_data.append(village_data)
            
            logger.info(f"Processed {len(processed_data)} villages from {file_path.name}")
            return processed_data
            
        except Exception as e:
            logger.error(f"Error processing {file_path}: {str(e)}")
            return []
    
    def process_all_files(self):
        """Process all Excel files in the data directory"""
        all_villages = []
        processing_stats = {}
        
        # Get all Excel files
        excel_files = list(self.data_dir.glob('*.xls')) + list(self.data_dir.glob('*.ods'))
        
        logger.info(f"Found {len(excel_files)} Excel files to process")
        
        for file_path in tqdm(excel_files, desc="Processing files"):
            villages = self.process_excel_file(file_path)
            all_villages.extend(villages)
            processing_stats[file_path.name] = len(villages)
        
        logger.info(f"Total villages processed: {len(all_villages)}")
        
        # Save processed data
        self.save_processed_data(all_villages, processing_stats)
        
        return all_villages, processing_stats
    
    def save_processed_data(self, villages, stats):
        """Save processed data to various formats"""
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        
        # Save as JSON
        json_path = self.output_dir / f'villages_{timestamp}.json'
        with open(json_path, 'w', encoding='utf-8') as f:
            json.dump(villages, f, ensure_ascii=False, indent=2)
        
        # Save as CSV
        df = pd.DataFrame(villages)
        csv_path = self.output_dir / f'villages_{timestamp}.csv'
        df.to_csv(csv_path, index=False, encoding='utf-8')
        
        # Save statistics
        stats_path = self.output_dir / f'processing_stats_{timestamp}.json'
        with open(stats_path, 'w') as f:
            json.dump(stats, f, indent=2)
        
        logger.info(f"Data saved to {json_path}, {csv_path}, and {stats_path}")
        
        # Generate summary report
        self.generate_summary_report(villages, stats, timestamp)
    
    def generate_summary_report(self, villages, stats, timestamp):
        """Generate a summary report of the processed data"""
        df = pd.DataFrame(villages)
        
        report = {
            'processing_timestamp': timestamp,
            'total_villages': len(villages),
            'total_states': df['state_name'].nunique(),
            'total_districts': df['district_name'].nunique(),
            'states_processed': list(df['state_name'].unique()),
            'file_statistics': stats,
            'data_quality': {
                'villages_with_population': len(df[df['population'].notna()]),
                'villages_with_households': len(df[df['households'].notna()]),
                'villages_with_area': len(df[df['area_sq_km'].notna()]),
                'villages_with_pin_code': len(df[df['pin_code'].notna()])
            }
        }
        
        report_path = self.output_dir / f'summary_report_{timestamp}.json'
        with open(report_path, 'w') as f:
            json.dump(report, f, indent=2)
        
        logger.info(f"Summary report saved to {report_path}")
        
        # Print summary
        print("\n" + "="*50)
        print("DATA PROCESSING SUMMARY")
        print("="*50)
        print(f"Total Villages: {report['total_villages']:,}")
        print(f"Total States: {report['total_states']}")
        print(f"Total Districts: {report['total_districts']}")
        print(f"Files Processed: {len(stats)}")
        print("="*50)

def main():
    """Main function to run the data processing"""
    # Set up paths
    data_dir = Path(__file__).parent.parent / 'all-india-villages-master-list-excel' / 'dataset'
    output_dir = Path(__file__).parent / 'processed_data'
    
    if not data_dir.exists():
        logger.error(f"Data directory not found: {data_dir}")
        return
    
    # Initialize processor
    processor = VillageDataProcessor(data_dir, output_dir)
    
    # Process all files
    villages, stats = processor.process_all_files()
    
    logger.info("Data processing completed successfully!")

if __name__ == "__main__":
    main()
